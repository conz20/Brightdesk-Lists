'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const root = require('node:path').join(__dirname, '..');
const read = file => fs.readFileSync(require('node:path').join(root, file), 'utf8');

test('customer UI does not offer separate desktop installer downloads', () => {
  const app = read('src/app.js');
  const preload = read('src/preload.js');
  const main = read('src/main.js');
  assert.doesNotMatch(app, /Download desktop installer|downloadDesktopInstaller/);
  assert.doesNotMatch(preload, /downloadDesktopInstaller|downloads:desktop-installer/);
  assert.doesNotMatch(main, /downloads:desktop-installer|createDesktopDownload|shell\\.openExternal/);
});

test('dictionary downloads and customer catalogue installation are disabled', () => {
  const service = read('src/dictionary-service.js');
  const main = read('src/main.js');
  const preload = read('src/preload.js');
  const app = read('src/app.js');
  const html = read('src/index.html');
  assert.doesNotMatch(service, /fetchUpstreamFile|this\\.fetch/);
  assert.match(service, /Additional dictionary packs are not included in this build/);
  assert.doesNotMatch(main, /dictionaries:install-catalog/);
  assert.doesNotMatch(preload, /installCatalogueDictionary|dictionaries:install-catalog/);
  assert.doesNotMatch(app, /installCatalogueDictionary|Downloading .*pinned open-source source/);
  assert.match(html, /only through a verified official Brightdesk update/i);
});

test('official product updates remain the supported customer update route', () => {
  const main = read('src/main.js');
  const preload = read('src/preload.js');
  assert.match(main, /updates:check/);
  assert.match(preload, /checkForUpdates/);
  assert.match(preload, /downloadUpdate/);
  assert.match(preload, /installUpdate/);
});

test('quality checks remain on GitHub-hosted runners with current toolchain pins', () => {
  const workflow = read('.github/workflows/quality.yml');
  const readme = read('README.md');
  assert.match(workflow, /runs-on:\\s*ubuntu-latest/);
  assert.match(workflow, /node-version:\\s*26\\.14\\.0/);
  assert.match(readme, /Node\\.js 26\\.14\\.0 LTS/);
  assert.match(readme, /Rust 1\\.100\\.1/);
  assert.doesNotMatch(workflow, /self-hosted/);
});
