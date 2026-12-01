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
  assert.match(read('.devcontainer/Dockerfile'), /^FROM node:26\\.14\\.0-bookworm/m);
  assert.match(workflow, /node-version: 26\\.14\\.0/);
});

test('Rust and GitHub Actions pins use the reviewed current versions', () => {
  assert.match(read('rust-toolchain.toml'), /channel=\"1\\.100\\.1\"/);
  assert.match(workflow, /toolchain: 1\\.100\\.1/);
  assert.match(workflow, /actions\\/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1/);
  assert.match(workflow, /actions\\/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1/);
  assert.doesNotMatch(workflow, /self-hosted|actions\\/checkout@v4|actions\\/setup-node@v4|toolchain: 1\\.99\\.1/);
});
