'use strict';

// The installed acceptance check (scripts/verify-installed-acceptance.js) is only as good as its stand-in internet
// and the files it prepares. These checks prove the stand-in keeps what each request carried, that customer words
// are found in it, and that the Excel file and interrupted template import it relies on behave as it expects.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');

const { standInInternet } = require('../scripts/verify-offline-work.js');
const { findWords, makeWorkbook, placeTemplate, interruptTemplateImport, answerSaveWindows, restoreSaveWindows, answerOpenWindows, restoreOpenWindows } = require('../scripts/verify-installed-acceptance.js');
const { createTemplateLibrary } = require('../src/template-library');
const { readTableFile } = require('../src/table-file');

function send(port, ...parts) {
  return new Promise(resolve => {
    const socket = net.connect(port, '127.0.0.1', async () => {
      for (const part of parts) {
        socket.write(part);
        await new Promise(done => setTimeout(done, 100));
      }
    });
    socket.on('data', () => {});
    socket.on('error', () => {});
    socket.on('close', resolve);
    setTimeout(() => socket.destroy(), 1500);
  });
}

test('customer words in an address, a header or the start of a secure connection are found', async () => {
  const internet = await standInInternet();
  try {
    const marker = 'BDLtestmarker';
    await send(internet.port, `GET http://example.invalid/search?q=${encodeURIComponent(`Item ${marker} alpha`)} HTTP/1.1\r\nHost: example.invalid\r\n\r\n`);
    await send(internet.port, `POST http://example.invalid/ HTTP/1.1\r\nX-List: ${marker}\r\n\r\n`);
    internet.connected = true;
    // A secure connection begins with a greeting that names the server; a leaking product could hide words there.
    await send(internet.port, 'CONNECT telemetry.invalid:443 HTTP/1.1\r\n\r\n', Buffer.concat([Buffer.from([0x16, 0x03, 0x01]), Buffer.from(`${marker}.telemetry.invalid`)]));
    await send(internet.port, 'CONNECT github.com:443 HTTP/1.1\r\n\r\n', Buffer.from([0x16, 0x03, 0x01, 0x00, 0x05]));

    assert.deepEqual(internet.asked, ['http://example.invalid/search?q=Item%20BDLtestmarker%20alpha', 'http://example.invalid/', 'telemetry.invalid:443', 'github.com:443']);
    const found = findWords(internet.carried, [marker, `Item ${marker} alpha`]);
    assert.deepEqual(
      [...new Set(found.map(item => item.target))],
      ['http://example.invalid/search?q=Item%20BDLtestmarker%20alpha', 'http://example.invalid/', 'telemetry.invalid:443']
    );
    assert.equal(found.some(item => item.target === 'github.com:443'), false);
  } finally {
    internet.close();
  }
});

test('a request without customer words passes', () => {
  assert.deepEqual(findWords([{ target: 'github.com:443', bytes: Buffer.from('CONNECT github.com:443 HTTP/1.1\r\n\r\n') }], ['BDLtestmarker', '/tmp/brightdesk-accept-BDLtestmarker']), []);
});

test('the Excel file is read by Lists and kept as a template; an import stopped half way is never offered', async () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'brightdesk-lists-accept-test-'));
  try {
    const file = path.join(folder, 'Stock BDLtestmarker.xlsx');
    await makeWorkbook(file, [
      ['Name', 'Count'],
      ['Imported BDLtestmarker one', 4],
      ['Imported BDLtestmarker two', 9]
    ]);
    const table = await readTableFile(file);
    assert.deepEqual(table.sheets[0].rows.slice(0, 2).map(row => row.map(String)), [
      ['Name', 'Count'],
      ['Imported BDLtestmarker one', '4']
    ]);

    const profile = path.join(folder, 'customer');
    const complete = await placeTemplate(profile, file);
    const half = await interruptTemplateImport(profile, file);
    const library = createTemplateLibrary({ root: path.join(profile, 'Templates'), families: ['sheet'] });
    const listed = (await library.list()).map(item => item.id);
    assert.deepEqual(listed, [complete]);
    assert.equal(listed.includes(half.staged), false);
    assert.equal(listed.includes(half.damaged), false);
    const opened = await readTableFile((await library.find(complete)).file);
    assert.match(JSON.stringify(opened.sheets[0].rows), /Imported BDLtestmarker two/);
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
});

// The check sends these helpers to the program's main process as text, so they must work on their own there.
// What they make belongs to that other context, so it is compared as plain values.
const vm = require('node:vm');
const { EventEmitter } = require('node:events');

const plain = value => JSON.parse(JSON.stringify(value));
function inFreshMainProcess() {
  const defaultSession = new EventEmitter();
  const electron = { session: { defaultSession } };
  const context = vm.createContext({});
  const run = (helper, value) => vm.runInContext(`(${helper})`, context)(electron, value);
  return { defaultSession, run, asked: () => plain(vm.runInContext('globalThis.brightdeskTestDownloads.asked', context)) };
}

// A download as Electron gives it to 'will-download': it asks for the Save window unless its place is set first.
function download(name, type = 'text/csv') {
  const item = new EventEmitter();
  item.getFilename = () => name;
  item.getMimeType = () => type;
  item.setSavePath = file => {
    item.savePath = file;
  };
  item.cancel = () => {
    item.cancelled = true;
    item.emit('done', {}, 'cancelled');
  };
  return item;
}

test('a download is given the chosen file instead of the Save window, and how it ended is noted', () => {
  const main = inFreshMainProcess();
  assert.equal(main.run(answerSaveWindows, { save: ['/work/List.csv'] }), true);
  const item = download('Stock BDL1.csv');
  main.defaultSession.emit('will-download', {}, item);
  assert.equal(item.savePath, '/work/List.csv');
  assert.deepEqual(main.asked(), [{ suggested: 'Stock BDL1.csv', type: 'text/csv', answered: '/work/List.csv', state: 'progressing' }]);
  item.emit('done', {}, 'completed');
  assert.equal(main.asked()[0].state, 'completed');
});

test('a download nobody expected is cancelled, and a failed one is noted as failed', () => {
  const main = inFreshMainProcess();
  main.run(answerSaveWindows, { save: ['/work/first.csv'] });
  const first = download('first.csv');
  const unexpected = download('picture.png', 'image/png');
  main.defaultSession.emit('will-download', {}, first);
  main.defaultSession.emit('will-download', {}, unexpected);
  first.emit('done', {}, 'interrupted');
  assert.equal(unexpected.cancelled, true);
  assert.equal(unexpected.savePath, undefined);
  assert.deepEqual(
    main.asked().map(item => [item.suggested, item.answered, item.state]),
    [
      ['first.csv', '/work/first.csv', 'interrupted'],
      ['picture.png', null, 'cancelled']
    ]
  );
});

test('answering again starts a new list with one listener, and downloads get their own Save window back afterwards', () => {
  const main = inFreshMainProcess();
  main.run(answerSaveWindows, { save: ['/work/one.csv'] });
  main.run(answerSaveWindows, { save: ['/work/two.csv'] });
  assert.equal(main.defaultSession.listenerCount('will-download'), 1);
  assert.deepEqual(main.asked(), []);
  const item = download('List.csv');
  main.defaultSession.emit('will-download', {}, item);
  assert.equal(item.savePath, '/work/two.csv');
  assert.equal(main.run(restoreSaveWindows), true);
  assert.equal(main.defaultSession.listenerCount('will-download'), 0);
  assert.equal(main.run(restoreSaveWindows), false);
});

test('putting the Save window back without having answered it changes nothing', () => {
  const main = inFreshMainProcess();
  assert.equal(main.run(restoreSaveWindows), false);
  assert.equal(main.defaultSession.listenerCount('will-download'), 0);
});

function withOpenWindow() {
  const own = async () => ({ canceled: false, filePaths: ['/the/real/window.xlsx'] });
  const electron = { dialog: { showOpenDialog: own } };
  const context = vm.createContext({});
  const run = (helper, value) => vm.runInContext(`(${helper})`, context)(electron, value);
  return { electron, own, run, asked: () => plain(vm.runInContext('globalThis.brightdeskTestOpenWindows.asked', context)) };
}

test('the Open window is answered with the chosen file, then cancelled, and noted with the file types it offered', async () => {
  const main = withOpenWindow();
  assert.equal(main.run(answerOpenWindows, { open: ['/work/Stock.xlsx'] }), true);
  const options = { properties: ['openFile'], filters: [{ name: 'CSV and Excel files', extensions: ['csv', 'xlsx'] }] };
  assert.deepEqual(plain(await main.electron.dialog.showOpenDialog({ id: 'window' }, options)), { canceled: false, filePaths: ['/work/Stock.xlsx'] });
  assert.deepEqual(plain(await main.electron.dialog.showOpenDialog(options)), { canceled: true, filePaths: [] });
  assert.deepEqual(main.asked(), [
    { extensions: ['csv', 'xlsx'], answered: '/work/Stock.xlsx' },
    { extensions: ['csv', 'xlsx'], answered: null }
  ]);
});

test("the program's own Open window comes back, also after answering twice", () => {
  const main = withOpenWindow();
  assert.equal(main.run(restoreOpenWindows), false);
  main.run(answerOpenWindows, { open: ['/work/one.xlsx'] });
  main.run(answerOpenWindows, { open: ['/work/two.xlsx'] });
  assert.notEqual(main.electron.dialog.showOpenDialog, main.own);
  assert.equal(main.run(restoreOpenWindows), true);
  assert.equal(main.electron.dialog.showOpenDialog, main.own);
});
