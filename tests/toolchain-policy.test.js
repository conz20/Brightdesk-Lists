'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const manifest = JSON.parse(read('package.json'));
const lock = JSON.parse(read('package-lock.json'));
const workflow = read('.github/workflows/quality.yml');

test('Node.js LTS is pinned consistently across manifests, setup files and CI', () => {
  assert.equal(manifest.engines.node, '26.14.0');
  assert.equal(lock.packages[''].engines.node, '26.14.0');
  assert.equal(read('.node-version').trim(), '26.14.0');
  assert.equal(read('.nvmrc').trim(), '26.14.0');
  assert.ok(read('.devcontainer/Dockerfile').includes('node:26.14.0-bookworm'));
  assert.ok(workflow.includes('node-version: 26.14.0'));
});

test('Rust and GitHub Actions pins use the reviewed current versions', () => {
  assert.ok(read('rust-toolchain.toml').includes('channel="1.100.1"'));
  assert.ok(workflow.includes('toolchain: 1.100.1'));
  assert.ok(workflow.includes('actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1'));
  assert.ok(workflow.includes('actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce'));
  assert.ok(!workflow.includes('self-hosted'));
  assert.ok(!workflow.includes('actions/checkout@v4'));
  assert.ok(!workflow.includes('actions/setup-node@v4'));
  assert.ok(!workflow.includes('toolchain: 1.99.1'));
});
