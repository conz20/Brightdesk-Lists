'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, 'src', file), 'utf8');
const app = read('app.js');
const main = read('main.js');
const preload = read('preload.js');

test('Lists does not offer separate external desktop installer downloads', () => {
  assert.doesNotMatch(app, /Download desktop (?:installer|version)/i);
  assert.doesNotMatch(app, /downloadDesktopInstaller|downloadStandaloneApp/);
});

test('renderer bridge and main process expose no external installer handoff', () => {
  assert.doesNotMatch(preload, /downloadDesktopInstaller|downloadStandaloneApp|downloads:(desktop-installer|standalone-app)/);
  assert.doesNotMatch(main, /downloads:(desktop-installer|standalone-app)|shell\.openExternal/);
});

test('the only configured runtime update client is the official updater', () => {
  assert.match(main, /require\(['"]electron-updater['"]\)/);
  assert.doesNotMatch(main, /https?\.request|axios\.|new WebSocket|new XMLHttpRequest/);
  assert.doesNotMatch(main, /fetch\s*\(/);
});

test('official update checking remains available while download and installation require customer action', () => {
  assert.match(main, /checkForUpdates/);
  assert.match(preload, /updates:check/);
  assert.match(preload, /updates:download/);
  assert.match(preload, /updates:install/);
  assert.match(app, /updateState\.status === 'available'[\s\S]*downloadUpdate/);
});
