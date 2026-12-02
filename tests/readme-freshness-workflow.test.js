'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('README freshness uses the private macOS runner rather than hosted billing', () => {
  const workflow = fs.readFileSync(path.resolve(__dirname, '..', '.github', 'workflows', 'readme-freshness.yml'), 'utf8');
  assert.match(workflow, /runs-on: self-hosted/);
  assert.doesNotMatch(workflow, /ubuntu-latest|windows-latest|macos-latest/);
});

test('README freshness checkout is SHA-pinned and shell is compatible with macOS Bash', () => {
  const workflow = fs.readFileSync(path.resolve(__dirname, '..', '.github', 'workflows', 'readme-freshness.yml'), 'utf8');
  const checkout = workflow.split(/\r?\n/).find(line => /uses:\s*actions\/checkout@/.test(line));
  assert.match(checkout || '', /@[0-9a-f]{40}$/);
  assert.match(workflow, /concurrency:/);
  assert.match(workflow, /cancel-in-progress: true/);
  assert.match(workflow, /while IFS= read -r file; do/);
  assert.doesNotMatch(workflow, /mapfile|readarray/);
  assert.match(workflow, /uses: \.\/\.github\/actions\/runner-workspace-cleanup/);
});
