'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const workflow = name => fs.readFileSync(
  path.join(__dirname, '..', '.github', 'workflows', name),
  'utf8'
);

test('Lists quality checks use the approved private Mac runner, not hosted runners', () => {
  const source = workflow('quality.yml');
  assert.match(source, /runs-on:\s*\[self-hosted, macOS, ARM64, brightdesk-product-ci\]/);
  assert.doesNotMatch(source, /runs-on:\s*ubuntu-latest/);
  assert.match(source, /node-version:\s*24\.22\.2/);
  assert.match(source, /toolchain:\s*1\.99\.1/);
  assert.match(source, /BRIGHTDESK_REQUIRE_NATIVE_ENGINE:\s*"1"/);
  assert.match(source, /npm run rust:check/);
  assert.match(source, /npm test/);
});

test('README freshness uses the approved private Mac runner and macOS-compatible Bash', () => {
  const source = workflow('readme-freshness.yml');
  assert.match(source, /runs-on:\s*\[self-hosted, macOS, ARM64, brightdesk-product-ci\]/);
  assert.doesNotMatch(source, /runs-on:\s*ubuntu-latest/);
  assert.doesNotMatch(source, /\bmapfile\b/);
  assert.match(source, /changed_files="\$\(git diff --name-only "\$DIFF_RANGE"\)"/);
  assert.match(source, /while IFS= read -r file; do/);
  assert.match(source, /done <<< "\$changed_files"/);
  assert.match(source, /README.md/);
});
