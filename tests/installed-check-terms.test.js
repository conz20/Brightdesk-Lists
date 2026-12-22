const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const script = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'verify-offline-work.js'), 'utf8');

test('the installed-program check waits for the Terms only where the installed copy shows them', () => {
  assert.match(script, /require\(["']\.\.\/src\/installer-terms-policy["']\)/);
  const gate = script.search(/shouldRequireFirstLaunchTerms\(\{\s*platform:\s*process\.platform,\s*isPackaged:\s*true\s*\}\)/);
  const wait = script.indexOf('Page.open(debugPort, /terms\\.html/i)');
  assert.ok(gate > -1, 'the check asks the same rule the product uses');
  assert.ok(wait > gate, 'the Terms window is only awaited after that rule says so');
});

test('that rule skips the in-product Terms on Windows and macOS installs but not on Linux', () => {
  const { shouldRequireFirstLaunchTerms } = require('../src/installer-terms-policy');
  assert.equal(shouldRequireFirstLaunchTerms({ platform: 'win32', isPackaged: true }), false);
  assert.equal(shouldRequireFirstLaunchTerms({ platform: 'darwin', isPackaged: true }), false);
  assert.equal(shouldRequireFirstLaunchTerms({ platform: 'linux', isPackaged: true }), true);
});
