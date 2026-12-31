'use strict';

// Runs the offline acceptance cases of the Brightdesk offline-first test matrix against the INSTALLED Brightdesk
// Lists, the program a customer gets from the installer. The internet is replaced by a stand-in that refuses every
// request (or, once "connected", lets a secure connection begin and then hangs up) and keeps the first bytes of
// each one, so the check can prove which places were asked for and that no customer words went with them.
//
// Cases (see docs/architecture/OFFLINE_FIRST_TEST_EXECUTION_MATRIX.md in Brightdesk-suite):
//   OF-003 a list, a column of its own, items; editing an item; sorting, filtering and searching; saved on this computer
//   OF-004 an Excel file chosen in the system's Open window with the Import button, and one brought in through the
//          product's own import window, become new lists; the list exported as CSV
//          through the Export button and the system's Save window, and the CSV file read back from disk
//   OF-005 a template import stopped half way is never offered and the complete one still opens
//   OF-007 the update check and an optional font download fail cleanly while work carries on and saves
//   OF-008 after reconnecting, the optional action works again and nothing is repeated by itself
//   OF-010 unique marker words in items, columns, list names, file names and folders never appear in any request
//   OF-011 bundled fonts, language packs and the speech model work offline; a missing language only affects itself
//   OF-012 lists kept under the earlier storage name are read offline and saved in the current one
//
// usage: node scripts/verify-installed-acceptance.js <path to the installed program> [--report=<file>] [--label=<text>]

const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { UPDATE_HOSTS, FONT_HOST, Page, until, pause, standInInternet, freePort, start, cutPower, leaveHome } = require('./verify-offline-work.js');

// Answers the system's Save window inside the program's main process, as a person would, with the files this check
// chose. Lists' Export hands the CSV to the window as a download, and a download asks for the Save window unless its
// place is already set, so setting the place answers the window. It runs there through Node's inspector (--inspect),
// so nothing in Brightdesk Lists is changed for the test. Each chosen file answers one download, in order; any other
// download is cancelled. Every download is noted with how it ended, so the check sees what Lists really wrote.
function answerSaveWindows(electron, chosen) {
  const downloads = electron.session.defaultSession;
  const store = (globalThis.brightdeskTestDownloads ||= {});
  if (store.listener) downloads.off('will-download', store.listener);
  store.asked = [];
  const queue = [...(chosen?.save || [])];
  store.listener = (event, item) => {
    const file = queue.shift() || null;
    const note = { suggested: String(item.getFilename()), type: String(item.getMimeType()), answered: file, state: 'progressing' };
    store.asked.push(note);
    if (!file) {
      note.state = 'cancelled';
      item.cancel();
      return;
    }
    item.setSavePath(file);
    item.once('done', (done, state) => {
      note.state = state;
    });
  };
  downloads.on('will-download', store.listener);
  return true;
}

// Gives downloads back their own Save window.
function restoreSaveWindows(electron) {
  const store = globalThis.brightdeskTestDownloads;
  if (!store?.listener) return false;
  electron.session.defaultSession.off('will-download', store.listener);
  store.listener = null;
  return true;
}

// Answers the system's Open window the same way: dialog.showOpenDialog is replaced in the main process with an answer
// of the files this check chose, one per window, in order; any other Open window is cancelled. Every window asked
// for is noted with the file types it offered.
function answerOpenWindows(electron, chosen) {
  const { dialog } = electron;
  const store = (globalThis.brightdeskTestOpenWindows ||= { own: dialog.showOpenDialog });
  store.asked = [];
  const queue = [...(chosen?.open || [])];
  dialog.showOpenDialog = async (...given) => {
    const options = (given.length > 1 ? given[given.length - 1] : given[0]) || {};
    const file = queue.shift() || null;
    store.asked.push({ extensions: (options.filters || []).flatMap(filter => filter.extensions || []), answered: file });
    return file ? { canceled: false, filePaths: [file] } : { canceled: true, filePaths: [] };
  };
  return true;
}

// Puts the program's own Open window back.
function restoreOpenWindows(electron) {
  const store = globalThis.brightdeskTestOpenWindows;
  if (!store?.own) return false;
  electron.dialog.showOpenDialog = store.own;
  return true;
}

const inMain = action => `value => (${action})(process.mainModule.require('electron'), value)`;

// Looks for any of the words in what the stand-in internet received, in the spellings a request could carry them.
function findWords(carried, words) {
  const found = [];
  for (const { target, bytes } of carried) {
    const texts = [bytes.toString('latin1'), bytes.toString('utf8'), bytes.toString('utf16le')];
    for (const word of words) {
      const spellings = [word, encodeURIComponent(word), word.replace(/ /g, '+')];
      if (texts.some(text => spellings.some(spelling => text.includes(spelling)))) found.push({ target, word });
    }
  }
  return found;
}

// An Excel file with these rows, made on this computer.
async function makeWorkbook(file, rows) {
  const ExcelJS = require('exceljs');
  const book = new ExcelJS.Workbook();
  book.addWorksheet('Stock').addRows(rows);
  await book.xlsx.writeFile(file);
}

// Puts the file in the customer's template library with the product's own library code (the Import a template
// button opens the system's Open window, which an unattended test cannot answer). Answers the template's id.
async function placeTemplate(profile, file) {
  const { createTemplateLibrary } = require('../src/template-library');
  const library = createTemplateLibrary({ root: path.join(profile, 'Templates'), families: ['sheet'] });
  const result = await library.importFile(file);
  if (!result.ok) throw new Error(`The template library did not take the file: ${result.message}`);
  return result.template.id;
}

// What a template import leaves when the computer stops at its write boundary: the library writes each template in
// a ".staging" folder and moves the finished folder into place in one step, so a stop before that step leaves a
// half-written staging folder. A second entry has its description cut short, as a damaged disk would leave it.
async function interruptTemplateImport(profile, file) {
  const root = path.join(profile, 'Templates');
  const bytes = fs.readFileSync(file);
  const staged = crypto.randomUUID();
  const halfway = path.join(root, '.staging', staged);
  fs.mkdirSync(halfway, { recursive: true });
  fs.writeFileSync(path.join(halfway, 'template.xlsx'), bytes.subarray(0, Math.floor(bytes.length / 2)));
  const damaged = crypto.randomUUID();
  const entry = path.join(root, 'Imported', damaged);
  fs.mkdirSync(entry, { recursive: true });
  fs.writeFileSync(path.join(entry, 'template.xlsx'), bytes);
  const description = JSON.stringify({ schemaVersion: 1, id: damaged, name: 'Cut short', file: 'template.xlsx', family: 'sheet', originalFileName: path.basename(file) });
  fs.writeFileSync(path.join(entry, 'template.json'), description.slice(0, Math.floor(description.length / 2)));
  return { staged, damaged };
}

class Cases {
  constructor() {
    this.results = [];
  }

  record(id, result, observed) {
    this.results.push({ id, result, observed });
    console.log(`${id}: ${result} - ${observed}`);
  }

  async check(id, what, steps) {
    try {
      const observed = await steps();
      // A known product gap is recorded as one, without stopping the rest; it is never counted as a pass.
      if (observed?.gap) this.record(id, 'Gap', observed.gap);
      else if (observed?.notRun) this.record(id, 'Not run', observed.notRun);
      else this.record(id, 'Pass', observed || what);
    } catch (error) {
      this.record(id, 'Fail', `${what}: ${error.message}`);
    }
  }

  failed() {
    return this.results.filter(item => item.result === 'Fail');
  }
}

// Accepts the Terms when the program asks for them (Linux packages do on first launch) and opens the work window.
// The window opens on Home, like Word's start screen; "home" keeps it there.
async function openProduct(program, profile, internet, { home = false } = {}) {
  const port = await freePort();
  const mainPort = await freePort();
  const child = start(program, profile, port, internet.port, [`--inspect=127.0.0.1:${mainPort}`]);
  try {
    const opened = await reachWork(child, port, home);
    opened.page.mainPort = mainPort;
    return opened;
  } catch (error) {
    // A program that never finished opening is stopped here, so it cannot hold the customer's folder.
    await cutPower(child);
    throw new Error(`${error.message}\nProgram said: ${child.said.slice(-1500)}`);
  }
}

async function reachWork(child, port, home) {
  const first = await Page.open(port, /(terms|index)\.html/i);
  if (/terms\.html/i.test(first.url)) {
    await until('the Terms', () =>
      first.run(`() => {
      const agree = document.querySelector('#agree');
      if (!agree) return false;
      agree.checked = true;
      agree.dispatchEvent(new Event('change', { bubbles: true }));
      const accept = document.querySelector('#accept');
      if (accept.disabled) return false;
      setTimeout(() => accept.click(), 50);
      return true;
    }`)
    );
  }
  first.close();
  const page = await Page.open(port, /index\.html/i);
  await until(
    'Brightdesk Lists to finish opening',
    () => page.run("() => document.readyState === 'complete' && !!document.getElementById('lists-wrap') && typeof allLists === 'function' && window.BrightdeskFrame?.isStarted()"),
    60
  );
  await pause(1500);
  if (!home) await leaveHome(page);
  return { child, page };
}

const kept = page => page.run("() => localStorage.getItem('brightdesk-docs-v3') || ''");
const lists = page => page.run('() => JSON.parse(JSON.stringify(allLists()))');
// The names of the items on show, top to bottom.
const shownTitles = page =>
  page.run(`() => [...document.querySelectorAll('#lists-table tbody tr')]
    .filter(row => row.getClientRects().length && !row.querySelector('.lists-no-records, .lists-group'))
    .map(row => row.cells[0]?.innerText.trim())`);

// Changes a field the way typing or choosing from its list does.
const SET = `(selector, value) => {
  const field = document.querySelector(selector);
  if (!field) throw new Error('Missing ' + selector);
  if (field.type === 'checkbox') field.checked = value === true;
  else field.value = value;
  field.dispatchEvent(new Event('input', { bubbles: true }));
  field.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}`;
const set = (page, selector, value) => page.run(SET, selector, value);

const formOpen = page =>
  until('the item form', () => page.run("() => { const form = document.getElementById('lists-record-form'); return !form.hidden && !!form.elements.namedItem('title') && form.getClientRects().length > 0; }"), 15);

// Adds an item through Add new item, typing its name and choosing the rest, then Save.
async function addItem(page, values) {
  await page.click('Add new item');
  await formOpen(page);
  await page.type('#lists-record-form [name="title"]', values.title);
  for (const [id, value] of Object.entries(values)) if (id !== 'title') await set(page, `#lists-record-form [name="${id}"]`, value);
  await page.run("() => document.getElementById('lists-record-form').requestSubmit()");
  await until(`the item "${values.title}"`, async () => (await page.run('() => JSON.parse(JSON.stringify(currentList()?.items || []))')).some(item => item.values.title === values.title));
}

// Searches as a person types. With the number of items a search should show, it waits up to 15 seconds for them,
// because a slow test computer can still be busy just after Lists starts; what it shows in the end is still checked.
async function search(page, words, expected) {
  await set(page, '#lists-search', words);
  if (expected === undefined) {
    await pause(600);
    return shownTitles(page);
  }
  const began = Date.now();
  let shown = [];
  try {
    await until(`the search for "${words}" to show ${expected} item(s)`, async () => {
      shown = await shownTitles(page);
      return shown.length === expected;
    }, 15);
  } catch {
    // Not shown in time: the caller's own check reports what was shown.
  }
  search.waited = Date.now() - began;
  return shown;
}

// One second of a quiet tone, made here, so dictation has real sound to work on without a microphone.
const DICTATE = `async () => {
  const sound = new Float32Array(16000);
  for (let i = 0; i < sound.length; i += 1) sound[i] = 0.05 * Math.sin((2 * Math.PI * 220 * i) / 16000);
  await window.brightdesk.startSpeech();
  try {
    const words = await window.brightdesk.recogniseSpeech(sound);
    return { started: true, answered: typeof words === 'string', words };
  } finally {
    await window.brightdesk.stopSpeech();
  }
}`;

async function main() {
  const program = process.argv[2] && path.resolve(process.argv[2]);
  if (!program || !fs.existsSync(program)) throw new Error('Give the path of the installed program.');
  const reportFile = process.argv.find(item => item.startsWith('--report='))?.slice('--report='.length);
  const label = process.argv.find(item => item.startsWith('--label='))?.slice('--label='.length) || 'installed program';

  const M = `BDL${crypto.randomBytes(5).toString('hex')}`;
  // Every place customer words appear: list and column names, items, a file, and the folders on this computer.
  const words = {
    list: `List ${M}`,
    column: `Amount ${M}`,
    apple: `Apple ${M}`,
    banana: `Banana ${M}`,
    cherry: `Cherry ${M}`,
    edited: `Edited ${M} note`,
    typedWhileFailing: `Added while offline ${M}`,
    imported: `Imported ${M}-xlsx`,
    importedList: `Stock ${M}`,
    chosenList: `Chosen ${M}`,
    legacy: `Legacy item ${M}-legacy`
  };
  const work = fs.mkdtempSync(path.join(os.tmpdir(), `brightdesk-accept-${M}-`));
  const profile = path.join(work, 'customer');
  const legacyProfile = path.join(work, 'earlier-customer');
  const importFile = path.join(work, `Stock ${M}.xlsx`);

  const cases = new Cases();
  const internet = await standInInternet();
  let child;
  let page;
  let fontAskedAt = Infinity;
  let columnId;
  let template;
  let interrupted;
  const report = {
    product: 'Brightdesk Lists',
    label,
    program,
    platform: `${os.type()} ${os.release()} ${os.version?.() || ''} (${process.platform} ${process.arch})`,
    commit: process.env.GITHUB_SHA || null,
    startedAt: new Date().toISOString()
  };
  try {
    await makeWorkbook(importFile, [
      ['Name', 'Count', 'Shelf'],
      [`${words.imported} one`, 4, 'Top'],
      [`${words.imported} two`, 9, 'Bottom'],
      [`${words.imported} three`, 2, 'Top']
    ]);

    // ---------- First launch: offline from the start ----------
    ({ child, page } = await openProduct(program, profile, internet));

    await cases.check('OF-003', 'Make a list and a column of its own, add and edit items, sort, filter and search, all saved on this computer', async () => {
      // A new list, through Add new item and the New list window.
      await page.click('Add new item');
      await page.type('.bd-dialog input[type="text"]', words.list);
      await page.click('Create list');
      await until('the new list', async () => (await lists(page)).some(list => list.title === words.list));

      // A number column, through Add column.
      await page.click('Add column');
      await until('the column form', () => page.run("() => document.getElementById('lists-column-form').getClientRects().length > 0"), 15);
      await page.type('#lists-column-name', words.column);
      await set(page, '#lists-column-type', 'number');
      await page.run("() => document.getElementById('lists-column-form').requestSubmit()");
      const column = await until('the new column', async () => (await page.run('() => JSON.parse(JSON.stringify(currentList().columns))')).find(item => item.name === words.column));
      columnId = column.id;
      if (column.type !== 'number') throw new Error(`The column was made as ${column.type}.`);

      // Three items, each through Add new item.
      await addItem(page, { title: words.apple, status: 'Done', [columnId]: '30' });
      await addItem(page, { title: words.banana, status: 'In progress', [columnId]: '10' });
      await addItem(page, { title: words.cherry, status: 'Not started', [columnId]: '20' });

      // Edit one: open it from its row, change the amount and the notes, Save.
      await page.run(`title => {
        const row = [...document.querySelectorAll('#lists-table tbody tr')].find(item => item.cells[0]?.innerText.includes(title));
        row.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
      }`, words.banana);
      await until('the item form for the edit', () => page.run("() => !!document.getElementById('lists-record-form').dataset.itemId && !document.getElementById('lists-record-form').hidden"), 15);
      await set(page, `#lists-record-form [name="${columnId}"]`, '50');
      await set(page, '#lists-record-form [name="notes"]', words.edited);
      await page.run("() => document.getElementById('lists-record-form').requestSubmit()");
      const banana = await until('the edited item', async () => {
        const items = await page.run('() => JSON.parse(JSON.stringify(currentList().items))');
        const found = items.find(item => item.values.title === words.banana);
        return found && Number(found.values[columnId]) === 50 && found.values.notes === words.edited && found;
      });

      // Sort by the new column, larger first, with the product's own sort choices.
      await page.run(`id => {
        document.getElementById('lists-sort-column').value = id;
        const direction = document.getElementById('lists-sort-direction');
        direction.value = 'desc';
        direction.dispatchEvent(new Event('change'));
      }`, columnId);
      const sorted = await until('the sorted items', async () => {
        const titles = await shownTitles(page);
        return titles.length === 3 && titles.join('|') === [words.banana, words.apple, words.cherry].join('|') && titles;
      }, 15);

      // Filter by status.
      await set(page, '#lists-status-filter', 'Done');
      const filtered = await until('the filtered items', async () => {
        const titles = await shownTitles(page);
        return titles.length === 1 && titles[0] === words.apple && titles;
      }, 15);
      await set(page, '#lists-status-filter', '');

      // Search.
      const found = await search(page, words.cherry, 1);
      if (found.length !== 1 || found[0] !== words.cherry) throw new Error(`Search showed ${JSON.stringify(found)}`);
      const byNote = await search(page, `${M} note`, 1);
      if (byNote.length !== 1 || byNote[0] !== words.banana) throw new Error(`Searching the notes showed ${JSON.stringify(byNote)}`);
      await search(page, '');

      await until('everything to be kept on this computer', async () => {
        const text = await kept(page);
        return [words.list, words.column, words.apple, words.banana, words.cherry, words.edited].every(word => text.includes(word));
      }, 15);
      const status = await page.run("() => document.getElementById('save-status')?.textContent || ''");
      return `list, a number column and three items made through the window; one item edited (amount ${banana.values[columnId]}, notes changed); sorted larger first ${JSON.stringify(sorted)}; status filter showed ${JSON.stringify(filtered)}; search found ${JSON.stringify(found)} by name and ${JSON.stringify(byNote)} by its notes; kept on this computer ("${status}")`;
    });

    await cases.check('OF-003/OF-011 dictation', 'Dictation with the bundled speech model and no internet', async () => {
      const asked = internet.asked.length;
      // Loading the speech model can take longer than one answer from the window may, so the window keeps the result.
      await page.run(`() => { window.__bdHeard = null; (${DICTATE})().then(value => { window.__bdHeard = value; }, error => { window.__bdHeard = { error: String(error?.message || error) }; }); return true; }`);
      const heard = await until('dictation to finish', () => page.run('() => window.__bdHeard'), 120);
      if (heard.error) throw new Error(heard.error);
      if (!heard.started || !heard.answered) throw new Error(JSON.stringify(heard));
      if (internet.asked.length !== asked) throw new Error(`Dictation asked the internet for: ${JSON.stringify(internet.asked.slice(asked))}`);
      const said = heard.words.trim() ? `it gave ${JSON.stringify(heard.words)} for synthetic sound` : 'it produced no words from synthetic sound (expected)';
      return `the bundled speech model started, processed one second of generated sound and stopped without any network request; ${said} - speech recognition itself was not verified (the test computers have no microphone)`;
    });

    await cases.check('OF-004 export', 'Save the list as CSV with the Export button; the text is made on this computer', async () => {
      // The text is read on its way to the Save window here; "OF-004 export file" writes it through that window.
      await page.run(`() => {
        window.__bdExported = [];
        window.__bdReal = { make: URL.createObjectURL, click: HTMLAnchorElement.prototype.click };
        const make = URL.createObjectURL;
        URL.createObjectURL = blob => { window.__bdExported.push(blob); return make.call(URL, blob); };
        const click = HTMLAnchorElement.prototype.click;
        HTMLAnchorElement.prototype.click = function () { if (this.download && this.href.startsWith('blob:')) { window.__bdSavedAs = this.download; return; } return click.call(this); };
      }`);
      let csv;
      try {
        await page.click('Export');
        csv = await until('the CSV text', () => page.run('async () => window.__bdExported.length && { name: window.__bdSavedAs, text: await window.__bdExported.at(-1).text() }'), 15);
      } finally {
        // The window gets its own downloads back, so the next case uses the real Export.
        await page.run('() => { URL.createObjectURL = window.__bdReal.make; HTMLAnchorElement.prototype.click = window.__bdReal.click; }');
      }
      for (const word of [words.column, words.apple, words.banana, words.cherry, '50']) if (!csv.text.includes(word)) throw new Error(`The CSV text lacks "${word}": ${csv.text.slice(0, 300)}`);
      return `the Export button made CSV text on this computer (${csv.text.split(/\r\n/).length} lines, file name "${csv.name}", with the new column and every item), read back here from the window`;
    });

    await cases.check('OF-004 export file', 'Export the list as a CSV file through the Export button and the system\u2019s Save window, and read the file back from disk', async () => {
      let main;
      try {
        main = await Page.open(page.mainPort, /./, 'node');
      } catch (error) {
        return { notRun: `The program's main process could not be reached with --inspect (${error.message}), so the system's Save window could not be answered.` };
      }
      const folder = path.join(work, `Exported ${M}`);
      fs.mkdirSync(folder, { recursive: true });
      const file = path.join(folder, `List ${M}.csv`);
      try {
        await main.run(inMain(answerSaveWindows), { save: [file] });
        await page.click('Export');
        const asked = await until("the system's Save window and the file", async () => {
          const list = await main.run('() => globalThis.brightdeskTestDownloads.asked');
          return list.length && list.every(item => item.state !== 'progressing') && list;
        }, 30);
        if (asked.length !== 1 || asked[0].state !== 'completed') throw new Error(`Lists' Save window was asked for ${JSON.stringify(asked)}`);
        if (!/\.csv$/i.test(asked[0].suggested)) throw new Error(`The Save window suggested "${asked[0].suggested}", not a CSV file.`);
        const text = fs.readFileSync(file, 'utf8');
        for (const word of [words.column, words.apple, words.banana, words.cherry, '50']) if (!text.includes(word)) throw new Error(`The CSV file lacks "${word}": ${text.slice(0, 300)}`);
        const left = fs.readdirSync(folder).filter(name => name !== path.basename(file));
        if (left.length) throw new Error(`Exporting left other files beside the CSV: ${JSON.stringify(left)}`);
        return `in the installed program, the Export button opened the system's Save window for "${asked[0].suggested}" (${asked[0].type || 'no type given'}); the test answered it with "${path.basename(file)}" in a folder of its own, and Lists wrote a CSV file of ${Buffer.byteLength(text)} bytes with the new column and every item, read back here from disk, and nothing else in that folder. The window was answered inside the program's main process, reached with --inspect, because an unattended test cannot click it.`;
      } finally {
        await main.run(inMain(restoreSaveWindows)).catch(() => {});
        main.close();
      }
    });

    await cases.check('OF-004 import through the Open window', "An Excel file chosen in the system's Open window with the Import button becomes a new list", async () => {
      let main;
      try {
        main = await Page.open(page.mainPort, /./, 'node');
      } catch (error) {
        return { notRun: `The program's main process could not be reached with --inspect (${error.message}), so the system's Open window could not be answered.` };
      }
      const before = fs.readFileSync(importFile);
      try {
        await main.run(inMain(answerOpenWindows), { open: [importFile] });
        await page.click('Import');
        await until('the import window', () => page.run("() => !!document.querySelector('dialog.bd-dialog[aria-label=\"New list from a file\"]')"), 30);
        await page.type('dialog.bd-dialog[aria-label="New list from a file"] input[type="text"]', words.chosenList);
        await page.click('Create list');
        const list = await until('the list from the chosen file', async () => (await lists(page)).find(item => item.title === words.chosenList && item.items.length === 3), 30);
        const asked = await main.run('() => globalThis.brightdeskTestOpenWindows.asked');
        if (asked.length !== 1 || asked[0].answered !== importFile) throw new Error(`Lists' Open window was asked for ${JSON.stringify(asked)}`);
        if (!asked[0].extensions.includes('xlsx')) throw new Error(`The Open window did not offer Excel files: ${JSON.stringify(asked[0].extensions)}`);
        if (!fs.readFileSync(importFile).equals(before)) throw new Error('Bringing the file in changed the file itself.');
        await until('the chosen list to be kept', async () => (await kept(page)).includes(words.chosenList), 15);
        return `in the installed program, the Import button opened the system's Open window offering ${JSON.stringify(asked[0].extensions)}; the test answered it with "${path.basename(importFile)}", and Lists made "${list.title}" with ${list.items.length} items, kept on this computer, and left the file unchanged. The window was answered inside the program's main process, reached with --inspect, because an unattended test cannot click it.`;
      } finally {
        await main.run(inMain(restoreOpenWindows)).catch(() => {});
        main.close();
      }
    });

    // A last word in and a sudden stop.
    await pause(4000);
    page.close();
    await cutPower(child);

    // ---------- While Lists is closed: an Excel file becomes a template, and a second import is cut off ----------
    template = await placeTemplate(profile, importFile);
    interrupted = await interruptTemplateImport(profile, importFile);

    // ---------- Second launch: offline, same customer ----------
    ({ child, page } = await openProduct(program, profile, internet, { home: true }));

    await cases.check('OF-005', 'A template import stopped half way is not offered; the complete one opens', async () => {
      const listed = (await page.run('() => window.brightdesk.templates.list()')).map(item => item.id);
      if (listed.includes(interrupted.staged) || listed.includes(interrupted.damaged)) throw new Error(`A half-written template was offered: ${JSON.stringify(listed)}`);
      if (!listed.includes(template)) throw new Error(`The complete template was not offered: ${JSON.stringify(listed)}`);
      const opened = await page.run('async id => JSON.stringify(await window.brightdesk.templates.open(id))', template);
      if (!opened.includes(`${words.imported} two`)) throw new Error(`The complete template opened without its rows: ${opened.slice(0, 200)}`);
      return `the half-written staging folder and the entry with its description cut short were not offered; the complete template opened with its rows. Lists keeps the lists themselves in Chromium's local storage, whose own journal cannot be stopped at a chosen byte from outside; the sudden stop after saving is covered by the reopen case.`;
    });

    await cases.check('OF-004 import', 'An Excel file becomes a new list through the product import window, and is found by search', async () => {
      await until('the template on the Home page', () =>
        page.run(`id => {
          const card = document.querySelector('[data-own-template="' + id + '"]');
          if (!card || !card.getClientRects().length) return false;
          card.click();
          return true;
        }`, template), 30);
      await page.click('Create');
      await until('the import window', () => page.run("() => !!document.querySelector('dialog.bd-dialog[aria-label=\"New list from a file\"]')"), 30);
      const preview = await page.run("() => document.querySelector('dialog.bd-dialog[aria-label=\"New list from a file\"]').innerText");
      await page.type('dialog.bd-dialog[aria-label="New list from a file"] input[type="text"]', words.importedList);
      await page.click('Create list');
      const list = await until('the list from the file', async () => (await lists(page)).find(item => item.title === words.importedList && item.items.length === 3));
      await leaveHome(page);
      // Creating a list from a file persists it before the sidebar selection is necessarily
      // settled on slower Intel Macs. Select the imported list exactly as a customer can.
      await page.click(words.importedList);
      await until('the imported list to become the active list', () =>
        page.run(title => currentList()?.title === title && currentList()?.items?.length === 3, words.importedList), 15);
      const found = await search(page, `${M}-xlsx two`, 1);
      await search(page, '');
      if (found.length !== 1) throw new Error(`Search in the imported list showed ${JSON.stringify(found)}`);
      await until('the imported list to be kept', async () => (await kept(page)).includes(`${words.imported} three`), 15);
      return `the installed program read the Excel file, its import window showed ${JSON.stringify(preview.split('\n').filter(Boolean).slice(0, 4))}..., and made "${list.title}" with ${list.items.length} items and columns ${JSON.stringify(list.columns.map(column => `${column.name} (${column.type})`))}; search found ${JSON.stringify(found)} after ${search.waited} ms. The file was put in the template library by the product's own library code; the Import button's Open window is its own case.`;
    });

    await cases.check('OF-002/OF-003 reopen', 'Everything is there after a sudden stop and a restart', async () => {
      const all = await until('the earlier list', async () => {
        const value = await lists(page);
        const list = value.find(item => item.title === words.list);
        return list && list.items.length === 3 && list;
      }, 20);
      const banana = all.items.find(item => item.values.title === words.banana);
      if (Number(banana.values[columnId]) !== 50 || banana.values.notes !== words.edited) throw new Error(`The edit was lost: ${JSON.stringify(banana.values)}`);
      if (!all.columns.some(column => column.name === words.column && column.type === 'number')) throw new Error('The column was lost.');
      await page.run('id => { const button = [...document.querySelectorAll("#lists-sidebar-items button")].find(item => item.textContent === id); button?.click(); }', words.list);
      const shown = await search(page, words.cherry, 1);
      await search(page, '');
      if (shown.length !== 1) throw new Error(`Search after reopening showed ${JSON.stringify(shown)}`);
      return `the list, its number column, all three items and the edit were kept; search found ${JSON.stringify(shown)} after ${search.waited} ms`;
    });

    await cases.check('OF-011', 'Bundled fonts and language packs work offline; a language that is not provided only affects itself', async () => {
      const fonts = await page.run(`async () => {
        const library = await window.brightdeskFonts.call('getLibrary');
        const families = library.value?.families || [];
        const bundled = families.filter(item => item.distribution === 'bundled' && item.status === 'ready');
        const first = bundled.find(item => item.files?.length);
        const face = first && (await window.brightdeskFonts.call('loadFace', first.id, first.files[0].face.id));
        const bytes = face?.value?.byteLength ?? face?.value?.length ?? 0;
        return { bundled: bundled.length, family: first?.family, bytes, error: library.error?.message || face?.error?.message };
      }`);
      if (!fonts.bundled || !fonts.bytes) throw new Error(`Bundled fonts: ${JSON.stringify(fonts)}`);
      const languages = await page.run(`async () => {
        const packs = await window.brightdesk.listLanguagePacks();
        const code = (packs.available || []).map(pack => pack.code).find(item => !/^en/i.test(item));
        const installed = code ? await window.brightdesk.installLanguagePack(code) : null;
        const proofing = code ? await window.brightdesk.setProofingLanguage(code) : null;
        let missing;
        try { await window.brightdesk.installLanguagePack('zz-ZZ'); missing = 'accepted'; } catch (error) { missing = error.message; }
        return { offered: (packs.available || []).length, code, installed, proofing, missing };
      }`);
      if (!languages.installed?.ok) throw new Error(`Language pack: ${JSON.stringify(languages)}`);
      if (languages.missing === 'accepted') throw new Error('A language that is not provided was accepted.');
      if (!(await kept(page)).includes(words.edited)) throw new Error('The lists changed.');
      return `${fonts.bundled} bundled font families, ${fonts.family} read (${fonts.bytes} bytes); language pack ${languages.code} of ${languages.offered} installed and chosen for proofing (${JSON.stringify(languages.proofing)}); a language that is not provided gave only its own message ("${languages.missing.slice(0, 120)}")`;
    });

    await cases.check('OF-011 spelling', 'A wrong word in a text box gets corrections offline', async () => {
      const set = await page.run("() => window.brightdesk.setProofingLanguage('en-AU')");
      await page.run(`() => {
        const box = document.createElement('textarea');
        box.id = 'spelling-box';
        box.style.cssText = 'position:fixed;left:200px;top:300px;width:600px;height:60px;z-index:2147483647;font:30px sans-serif;padding:0;border:0';
        (document.querySelector('dialog[open]') || document.body).append(box);
      }`);
      let choices = [];
      // The checker of Windows starts with the first word, so type again until it answers.
      for (let i = 0; i < 12 && choices.length < 4; i += 1) {
        await page.run("() => { const box = document.getElementById('spelling-box'); document.querySelector('.bd-spelling-menu')?.hidePopover(); box.value = ''; box.focus(); }");
        for (const key of 'recieved here ') {
          await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key, text: key });
          await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key });
        }
        await new Promise(done => setTimeout(done, 1000));
        for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x: 240, y: 318, button: 'right', clickCount: 1 });
        await new Promise(done => setTimeout(done, 500));
        choices = await page.run("() => [...document.querySelectorAll('.bd-spelling-menu button')].map(button => button.textContent)");
      }
      await page.run("() => { document.querySelector('.bd-spelling-menu')?.hidePopover(); document.getElementById('spelling-box').remove(); }");
      if (!choices.includes('received')) throw new Error(`Spelling: ${JSON.stringify({ set, choices })}`);
      return `"recieved" was found wrong and "received" was offered (${set.code || 'the checker of macOS'})`;
    });

    await cases.check('OF-007', 'The update check and a font download fail cleanly offline while work goes on and saves', async () => {
      fontAskedAt = Math.min(fontAskedAt, internet.asked.length);
      const outcome = await page.run(`async words => {
        const settle = promise => Promise.race([Promise.resolve(promise).then(value => ({ settled: true, value }), error => ({ settled: true, error: String(error?.message || error) })), new Promise(done => setTimeout(() => done({ settled: false }), 30000))]);
        const library = (await window.brightdeskFonts.call('getLibrary')).value;
        const wanted = library.families.find(item => item.status === 'download-required');
        const download = wanted ? settle(window.brightdeskFonts.call('download', wanted.id)) : Promise.resolve({ settled: true, value: 'none to download' });
        const update = settle(window.brightdesk.checkForUpdates());
        // Meanwhile the customer adds an item, the way the item form's Save does.
        replaceCurrentList(window.BrightdeskListsService.addItem(currentList(), { values: { title: words } }));
        const [fontResult, updateResult] = await Promise.all([download, update]);
        const after = wanted && (await window.brightdeskFonts.call('getLibrary')).value.families.find(item => item.id === wanted.id);
        return { font: wanted?.family, fontId: wanted?.id, fontResult, statusAfter: after?.status, updateResult };
      }`, words.typedWhileFailing);
      if (!outcome.fontResult.settled || !outcome.updateResult.settled) throw new Error(`An optional action did not finish: ${JSON.stringify(outcome)}`);
      if (outcome.fontId && (!outcome.fontResult.value?.error || outcome.statusAfter !== 'download-required')) throw new Error(`The font download claimed to work offline or left something behind: ${JSON.stringify(outcome)}`);
      await until('the item added meanwhile to be kept', async () => (await kept(page)).includes(words.typedWhileFailing), 15);
      report.fontTried = outcome.fontId;
      return `font "${outcome.font}" download ended with "${String(outcome.fontResult.value?.error?.message || '').slice(0, 120)}" and stayed not downloaded; update check answered ${JSON.stringify(outcome.updateResult.value || outcome.updateResult.error).slice(0, 160)}; an item added meanwhile was saved`;
    });

    await cases.check('OF-008', 'After reconnecting, without a restart, the optional action works again and nothing is repeated by itself', async () => {
      internet.connected = true;
      const before = internet.asked.length;
      await pause(10000);
      const unasked = internet.asked.slice(before).filter(target => !UPDATE_HOSTS.test(target));
      if (unasked.length) throw new Error(`Requests nobody asked for after reconnecting: ${JSON.stringify(unasked)}`);
      // The stand-in hangs up once the secure connection begins, so the answer itself is a failure; what counts is
      // that the request went out again from the same running program.
      await page.run("() => { window.brightdeskFonts.call('refreshCatalogue').catch(() => {}); return true; }");
      await until('asking for new fonts to reach the catalogue after reconnecting', () => internet.reached.includes(FONT_HOST), 45);
      const text = await kept(page);
      if (![words.edited, words.typedWhileFailing, `${words.imported} three`].every(word => text.includes(word))) throw new Error('The work changed after reconnecting.');
      return 'nothing was asked for in the 10 seconds after reconnecting (the failed font download was not repeated); asking for new fonts reached the catalogue again; the work was unchanged';
    });
    internet.connected = false;
    page.close();
    await cutPower(child);

    // ---------- Earlier storage name: a fresh customer whose lists are kept the way earlier versions kept them ----------
    await cases.check('OF-012', 'Lists kept under the earlier storage name are read offline and saved in the current one', async () => {
      ({ child, page } = await openProduct(program, legacyProfile, internet));
      await page.run(`words => {
        const list = window.BrightdeskListsService.addItem(window.BrightdeskListsService.createList({ title: 'Legacy list' }), { values: { title: words, status: 'Done' } });
        const docs = JSON.parse(localStorage.getItem('brightdesk-docs-v3') || '{}');
        docs.lists = { title: 'My lists', lists: [list] };
        localStorage.removeItem('brightdesk-docs-v3');
        localStorage.setItem('brightdesk-docs-v2', JSON.stringify(docs));
      }`, words.legacy);
      await pause(4000);
      page.close();
      await cutPower(child);
      ({ child, page } = await openProduct(program, legacyProfile, internet));
      const read = await until('the earlier list', async () => {
        const all = await lists(page);
        const found = all.find(item => item.items.some(entry => entry.values.title === words.legacy));
        return found && { title: found.title, items: found.items.length };
      }, 20);
      if (await page.run("() => localStorage.getItem('brightdesk-docs-v3') !== null && localStorage.getItem('brightdesk-docs-v3').includes('Legacy list')")) throw new Error('The current storage already held the earlier list before any change.');
      await page.run(`() => { const list = allLists().find(item => item.title === 'Legacy list'); replaceCurrentList(window.BrightdeskListsService.renameList(list, 'Legacy list kept')); }`);
      await until('the earlier list to be saved in the current format', async () => (await kept(page)).includes(words.legacy), 15);
      page.close();
      await cutPower(child);
      return `the earlier list "${read.title}" (${read.items} item) was read from the earlier storage name and, after a change, saved under the current one. Lists has no separate migration step that could be stopped half way: the earlier name is read when the window opens and the current one is written by the next save.`;
    });
    page = null;
    child = null;

    // ---------- What went out ----------
    await cases.check('OF-010', 'No customer words, file names or folders were sent; only allowed places were asked for', async () => {
      const leaks = findWords(internet.carried, [M, profile, work]);
      if (leaks.length) throw new Error(`Customer words in requests: ${JSON.stringify(leaks)}`);
      const places = [...new Set(internet.asked)];
      const outside = places.filter(target => target !== FONT_HOST && !UPDATE_HOSTS.test(target));
      if (outside.length) throw new Error(`Places outside the allowlist: ${JSON.stringify(outside)}`);
      const earlyFont = internet.asked.slice(0, fontAskedAt).filter(target => target === FONT_HOST);
      if (earlyFont.length) throw new Error('The font catalogue was asked before the customer asked for a font.');
      return `${internet.carried.length} requests were inspected (start lines, headers and the start of each secure connection; the stand-in hangs up there, so nothing more could be sent); none carried the marker ${M}, the Excel file name, or the customer folders. Places asked for: ${places.join(', ') || 'none'}`;
    });

    report.notRun = [
      { id: 'OF-005 lists storage', reason: "The lists live in Chromium's local storage, whose journal cannot be stopped at a chosen byte from outside; a sudden stop after saving is covered by the reopen case." },
      { id: 'OF-007 language-resource download', reason: 'Brightdesk Lists offers no online language-resource download; its language packs are bundled.' },
      { id: 'OF-012 interrupted migration', reason: 'There is no separate migration write to interrupt: the earlier storage name is read on opening and the current one written by the next save.' },
      { id: 'Dictation with a microphone', reason: 'The test computers have no microphone; speech recognition itself was not verified.' }
    ];
  } catch (error) {
    const view = page ? await page.describe().catch(() => 'window gone') : 'no window';
    cases.record('run', 'Fail', `${error.message}\nWindow: ${view}\nProgram said: ${child?.said.slice(-1500)}`);
  } finally {
    page?.close();
    if (child) await cutPower(child);
    internet.close();
    fs.rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  }

  report.finishedAt = new Date().toISOString();
  report.cases = cases.results;
  report.addresses = [...new Set(internet.asked)];
  if (reportFile) {
    fs.mkdirSync(path.dirname(path.resolve(reportFile)), { recursive: true });
    fs.writeFileSync(reportFile, JSON.stringify(report, null, 2));
  }
  const failed = cases.failed();
  if (failed.length) throw new Error(`${failed.length} offline acceptance case(s) failed on ${label}: ${failed.map(item => item.id).join(', ')}`);
  const open = cases.results.filter(item => item.result !== 'Pass').map(item => `${item.id} (${item.result})`);
  console.log(`No offline acceptance case failed on ${label} (${report.platform}).${open.length ? ` Not passed and recorded as such: ${open.join(', ')}.` : ''}`);
}

module.exports = { findWords, openProduct, makeWorkbook, placeTemplate, interruptTemplateImport, answerSaveWindows, restoreSaveWindows, answerOpenWindows, restoreOpenWindows };

if (require.main === module)
  main().then(
    () => process.exit(0),
    error => {
      console.error(error.message);
      process.exit(1);
    }
  );
