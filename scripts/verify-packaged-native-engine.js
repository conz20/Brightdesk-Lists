#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const APP_ID = 'lists';
const PRODUCT_NAME = 'Brightdesk Lists';
const PLATFORM_PATHS = Object.freeze({
  win: ['win-unpacked', 'resources'],
  mac: ['mac-universal', PRODUCT_NAME + '.app', 'Contents', 'Resources'],
  linux: ['linux-unpacked', 'resources']
});

function packagedAddonPath(platform) {
  const platformPath = PLATFORM_PATHS[platform];
  if (!platformPath) throw new Error('Choose win, mac or linux.');
  return path.join(ROOT, 'release', 'apps', APP_ID, ...platformPath, 'app.asar.unpacked', 'native', 'brightdesk_engine.node');
}

function verifyPackagedNativeEngine(platform = process.argv[2]) {
  const addonPath = packagedAddonPath(platform);
  if (!fs.existsSync(addonPath) || !fs.statSync(addonPath).isFile()) {
    throw new Error('The packaged Brightdesk Lists Rust addon is missing: ' + addonPath);
  }

  // Load from Electron Builder's real app.asar.unpacked folder, not Cargo's
  // target directory or the repository's development native/ directory.
  const addon = require(addonPath);
  for (const name of ['engineInfo', 'searchTextMatches']) {
    assert.equal(typeof addon[name], 'function', 'The packaged Rust addon must export ' + name + '().');
  }
  const info = addon.engineInfo();
  assert.ok(Array.isArray(info.capabilities) && info.capabilities.includes('local-record-search'),
    'The packaged Lists addon must report its local-record-search capability.');
  assert.deepEqual(addon.searchTextMatches('contact', ['Taylor is a contact', 'meeting notes', 'CONTACTS']), [0, 2],
    'The packaged native addon must execute the local text-matching workload.');
  assert.throws(() => addon.searchTextMatches('é', ['contact']), /ASCII/i,
    'The packaged native addon must reject unsupported Unicode fast-path input.');

  process.stdout.write('Verified packaged Brightdesk Lists Rust addon on ' + platform + '.\n');
  process.stdout.write(JSON.stringify({
    addon: path.relative(ROOT, addonPath),
    engine: info.engine,
    capabilities: info.capabilities,
    native: true,
    networkAccess: false
  }, null, 2) + '\n');
  return { addonPath, info };
}

if (require.main === module) {
  try {
    verifyPackagedNativeEngine();
  } catch (error) {
    process.stderr.write((error && error.stack) || String(error));
    process.stderr.write('\n');
    process.exitCode = 1;
  }
}

module.exports = { packagedAddonPath, verifyPackagedNativeEngine };