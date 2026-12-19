'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { getUpdaterPreferences } = require('../src/update-policy');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, 'src', file), 'utf8');

test('official update checks never download or install without a customer action', () => {
  assert.deepEqual(getUpdaterPreferences(), {
    autoDownload: false,
    autoInstallOnAppQuit: false
  });
});

test('the main process applies customer-controlled updater preferences', () => {
  const main = read('main.js');
  assert.match(main, /Object\.assign\(autoUpdater, getUpdaterPreferences\(\)\)/);
  assert.doesNotMatch(main, /autoUpdater\.autoDownload\s*=\s*true/);
  assert.doesNotMatch(main, /autoUpdater\.autoInstallOnAppQuit\s*=\s*true/);
});

test('an available update exposes a separate download action and downloaded updates expose restart/install', () => {
  const app = read('app.js');
  const preload = fs.readFileSync(path.join(root, 'src', 'preload.js'), 'utf8');
  const main = read('main.js');
  assert.match(app, /window\.brightdesk\.downloadUpdate\(\)/);
  assert.match(app, /window\.brightdesk\.installUpdate\(\)/);
  assert.match(preload, /updates:download/);
  assert.match(preload, /updates:install/);
  assert.match(main, /ipcMain\.handle\('updates:download'/);
  assert.match(main, /ipcMain\.handle\('updates:install'/);
});

test('update checks remain available and are independent of download consent', () => {
  const main = read('main.js');
  assert.match(main, /checkForUpdates/);
  assert.match(main, /setTimeout\(\(\) => checkForUpdates/);
  assert.match(main, /setInterval\(\(\) => checkForUpdates/);
});

test('the explicit update-download action is translated in every bundled language', () => {
  for (const locale of ['en-AU', 'de-DE', 'es-ES', 'fr-FR']) {
    const pack = JSON.parse(fs.readFileSync(path.join(root, 'src', 'languages', locale + '.json'), 'utf8'));
    assert.equal(typeof pack.translations['common.downloadUpdate'], 'string', locale + ' download label is missing');
    assert.ok(pack.translations['common.downloadUpdate'].trim().length > 0, locale + ' download label is empty');
  }
});

test('the available-update message does not promise an automatic download', () => {
  assert.match(read('main.js'), /Download the update when you are ready/);
  assert.doesNotMatch(read('main.js'), /Downloading the suite and updated product features automatically/);
});
