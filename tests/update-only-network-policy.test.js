'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, 'src', file), 'utf8');
const main = read('main.js');
const preload = read('preload.js');
const app = read('app.js');

test('the standalone updater uses official updater preferences and never auto-downloads or auto-installs', () => {
  assert.match(main, /require\(['"]electron-updater['"]\)/);
  assert.match(main, /Object\.assign\(autoUpdater, getUpdaterPreferences\(\)\)/);
  assert.doesNotMatch(main, /autoUpdater\.autoDownload\s*=\s*true/);
  assert.doesNotMatch(main, /autoUpdater\.autoInstallOnAppQuit\s*=\s*true/);
  assert.match(main, /autoUpdater\.on\('update-available'/);
  assert.match(main, /autoUpdater\.on\('update-downloaded'/);
});

test('checking for an update cannot trigger the download or installation handler', () => {
  assert.match(main, /ipcMain\.handle\('updates:check'/);
  assert.match(main, /ipcMain\.handle\('updates:download'/);
  assert.match(main, /ipcMain\.handle\('updates:install'/);
  assert.equal((main.match(/autoUpdater\.downloadUpdate\(\)/g) || []).length, 1);
  assert.equal((main.match(/autoUpdater\.quitAndInstall\(\)/g) || []).length, 1);
  assert.doesNotMatch(main, /autoUpdater\.on\('update-available'[^\n]*downloadUpdate/);
});

test('renderer provides separate explicit download and restart-to-install actions', () => {
  assert.match(preload, /downloadUpdate: \(\) => ipcRenderer\.invoke\('updates:download'\)/);
  assert.match(preload, /installUpdate: \(\) => ipcRenderer\.invoke\('updates:install'\)/);
  assert.match(app, /updateState\.status === 'available'[\s\S]*window\.brightdesk\.downloadUpdate\(\)/);
  assert.match(app, /updateState\.status === 'downloaded'[\s\S]*window\.brightdesk\.installUpdate\(\)/);
});

test('automatic periodic checks do not silently start update downloads', () => {
  assert.match(main, /checkForUpdates/);
  assert.match(main, /setTimeout\(\(\) => checkForUpdates/);
  assert.match(main, /setInterval\(\(\) => checkForUpdates/);
  assert.doesNotMatch(main, /setInterval\([^\n]*downloadUpdate/);
});
