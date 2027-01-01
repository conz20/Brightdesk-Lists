'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { getUpdaterPreferences } = require('../src/update-policy');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, 'src', file), 'utf8');

test('official update checks never download or install without customer consent', () => {
  assert.deepEqual(getUpdaterPreferences(), {
    autoDownload: false,
    autoInstallOnAppQuit: false, requestHeaders: { 'x-user-staging-id': 'none' }
  });
});

test('main process applies customer-controlled updater preferences', () => {
  const main = read('main.js');
  assert.match(main, /Object\.assign\(autoUpdater, getUpdaterPreferences\(\)\)/);
  assert.doesNotMatch(main, /autoUpdater\.autoDownload\s*=\s*true/);
  assert.doesNotMatch(main, /autoUpdater\.autoInstallOnAppQuit\s*=\s*true/);
  assert.doesNotMatch(main, /suite installer|updated product features/i);
});

test('available update offers a separate customer download and install action', () => {
  const app = read('app.js');
  const preload = read('preload.js');
  const main = read('main.js');
  assert.match(app, /updateState\.status === 'available'[\s\S]*window\.brightdesk\.downloadUpdate\(\)/);
  assert.match(app, /updateState\.status === 'downloaded'[\s\S]*window\.brightdesk\.installUpdate\(\)/);
  assert.match(preload, /downloadUpdate: \(\) => ipcRenderer\.invoke\('updates:download'\)/);
  assert.match(preload, /installUpdate: \(\) => ipcRenderer\.invoke\('updates:install'\)/);
  assert.match(main, /ipcMain\.handle\('updates:download'/);
  assert.match(main, /ipcMain\.handle\('updates:install'/);
});

test('official update checking remains scheduled independently of download consent', () => {
  const main = read('main.js');
  assert.match(main, /checkForUpdates/);
  assert.match(main, /setTimeout\(\(\) => checkForUpdates/);
  assert.match(main, /setInterval\(\(\) => checkForUpdates/);
});

test('all bundled interface languages translate update actions', () => {
  for (const locale of ['en-AU', 'de-DE', 'es-ES', 'fr-FR']) {
    const file = path.join(root, 'src', 'languages', locale + '.json');
    const pack = JSON.parse(fs.readFileSync(file, 'utf8'));
    for (const key of ['common.updateDownload', 'common.updateInstall', 'common.updateDownloadStarting', 'common.updateActionFailed']) {
      assert.equal(typeof pack.translations[key], 'string', locale + ' is missing ' + key);
      assert.ok(pack.translations[key].trim(), locale + ' has an empty value for ' + key);
    }
  }
});
