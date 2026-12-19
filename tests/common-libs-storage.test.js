'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const readText = file => fs.readFileSync(path.join(root, file), 'utf8');
const readBytes = file => fs.readFileSync(path.join(root, file));
const vendorPath = 'src/vendor/brightdesk-common-libs/json-storage.js';
const provenancePath = 'src/vendor/brightdesk-common-libs/UPSTREAM.json';

function createMemoryStorage(seed = {}) {
  const values = new Map(Object.entries(seed));
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    snapshot() { return Object.fromEntries(values); }
  };
}

test('vendored Common-Libs storage source matches its immutable upstream provenance', () => {
  const source = readBytes(vendorPath);
  const provenance = JSON.parse(readText(provenancePath));
  const gitBlobSha = createHash('sha1')
    .update(Buffer.concat([Buffer.from('blob ' + source.length + '\0'), source]))
    .digest('hex');

  assert.equal(provenance.repository, 'conz20/Brightdesk-Common-Libs');
  assert.match(provenance.commit, /^[a-f0-9]{40}$/);
  assert.equal(provenance.commit, '5adecbc4d1e4236a1587bd295addeb706f1aab86');
  assert.equal(provenance.sourcePath, 'src/browser/json-storage.js');
  assert.equal(provenance.apiVersion, '0.1');
  assert.equal(gitBlobSha, provenance.gitBlobSha);
});

test('shared storage reads the current document key before the legacy migration key', () => {
  const storage = createMemoryStorage({
    'brightdesk-docs-v3': JSON.stringify({ pages: { title: 'Current' } }),
    'brightdesk-docs-v2': JSON.stringify({ pages: { title: 'Legacy' } })
  });
  const api = require(path.join(root, vendorPath));
  const result = api.readJsonValue(storage, 'brightdesk-docs-v3', {
    fallbackKeys: ['brightdesk-docs-v2'],
    fallbackValue: null
  });

  assert.equal(result.pages.title, 'Current');
});

test('shared storage falls back to the legacy key when the current document key is absent', () => {
  const storage = createMemoryStorage({
    'brightdesk-docs-v2': JSON.stringify({ pages: { title: 'Legacy' } })
  });
  const api = require(path.join(root, vendorPath));
  const result = api.readJsonValue(storage, 'brightdesk-docs-v3', {
    fallbackKeys: ['brightdesk-docs-v2'],
    fallbackValue: null
  });

  assert.equal(result.pages.title, 'Legacy');
});

test('shared storage writes JSON that can be read back without changing its value', () => {
  const storage = createMemoryStorage();
  const api = require(path.join(root, vendorPath));
  const value = { installedApps: ['lists', 'pages'], setupComplete: true };

  api.writeJsonValue(storage, 'brightdesk-app-setup-v1', value);

  assert.deepEqual(
    api.readJsonValue(storage, 'brightdesk-app-setup-v1', { fallbackValue: null }),
    value
  );
});

test('shared storage rejects malformed JSON instead of silently replacing user data', () => {
  const storage = createMemoryStorage({ 'brightdesk-docs-v3': '{not valid JSON' });
  const api = require(path.join(root, vendorPath));

  assert.throws(
    () => api.readJsonValue(storage, 'brightdesk-docs-v3', { fallbackValue: null }),
    SyntaxError
  );
});

test('shared clone returns a detached JSON-compatible copy', () => {
  const api = require(path.join(root, vendorPath));
  const original = { documents: [{ title: 'Original' }] };
  const copy = api.cloneJsonValue(original);

  assert.notEqual(copy, original);
  assert.deepEqual(copy, original);
  copy.documents[0].title = 'Changed copy';
  assert.equal(original.documents[0].title, 'Original');
});

test('Lists loads the local helper before app.js and uses it for document and app-setup JSON', () => {
  const html = readText('src/index.html');
  const app = readText('src/app.js');
  const helperIndex = html.indexOf('vendor/brightdesk-common-libs/json-storage.js');
  const appIndex = html.lastIndexOf('app.js');

  assert.ok(helperIndex >= 0, 'the local Common-Libs helper must be included');
  assert.ok(appIndex > helperIndex, 'the helper must load before the Lists application');
  assert.match(app, /const commonJsonStorage = window\.BrightdeskCommonLibs;/);
  assert.match(app, /function clone\(value\) \{\s*return commonJsonStorage\.cloneJsonValue\(value\);\s*\}/);
  assert.match(app, /commonJsonStorage\.readJsonValue\(localStorage, 'brightdesk-docs-v3'/);
  assert.match(app, /fallbackKeys:\s*\['brightdesk-docs-v2'\]/);
  assert.match(app, /commonJsonStorage\.writeJsonValue\(localStorage, 'brightdesk-docs-v3', state\.docs\)/);
  assert.match(app, /commonJsonStorage\.readJsonValue\(localStorage, 'brightdesk-app-setup-v1'/);
  assert.match(app, /commonJsonStorage\.writeJsonValue\(localStorage, 'brightdesk-app-setup-v1'/);
});
