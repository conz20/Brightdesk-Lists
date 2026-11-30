'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const workflowDir = path.join(root, '.github', 'workflows');
const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');

test('Lists CI policy requires included GitHub-hosted runners only', () => {
  const files = fs.readdirSync(workflowDir).filter(file => /\\.ya?ml$/i.test(file));
  assert.ok(files.length > 0, 'workflow definitions must exist');
  for (const file of files) {
    const source = fs.readFileSync(path.join(workflowDir, file), 'utf8');
    assert.doesNotMatch(source, /self-hosted/i, file);
    assert.match(source, /runs-on:\\s*ubuntu-latest/, file);
  }
});

test('Lists README prohibits personal runners and paid Actions overages', () => {
  assert.match(readme, /GitHub-hosted Ubuntu runners/);
  assert.match(readme, /Self-hosted runners and an owner's personal computer are not authorised/);
  assert.match(readme, /paid overages must not be enabled/);
});
