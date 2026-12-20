'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  NATIVE_NAMES,
  getPlatformPlan,
  verifyUniversalMacBinary
} = require('../scripts/build-native');

test('Lists Rust native build targets Windows x64, Linux x64 and universal macOS', () => {
  assert.equal(getPlatformPlan('win32', 'x64').targets[0], 'x86_64-pc-windows-msvc');
  assert.equal(getPlatformPlan('linux', 'x64').targets[0], 'x86_64-unknown-linux-gnu');
  assert.deepEqual(getPlatformPlan('darwin', 'arm64').targets, [
    'aarch64-apple-darwin',
    'x86_64-apple-darwin'
  ]);
  assert.deepEqual(getPlatformPlan('darwin', 'x64').targets, [
    'aarch64-apple-darwin',
    'x86_64-apple-darwin'
  ]);
  assert.equal(NATIVE_NAMES.win32, 'brightdesk_engine.dll');
  assert.equal(NATIVE_NAMES.linux, 'libbrightdesk_engine.so');
  assert.equal(NATIVE_NAMES.darwin, 'libbrightdesk_engine.dylib');
});

test('Lists rejects unsupported host architectures rather than producing incomplete packages', () => {
  assert.throws(() => getPlatformPlan('linux', 'arm64'), /currently supports Windows\/Linux x64/);
  assert.throws(() => getPlatformPlan('win32', 'arm64'), /currently supports Windows\/Linux x64/);
  assert.throws(() => getPlatformPlan('freebsd', 'x64'), /Windows, macOS and Linux only/);
});

test('Lists verifies both required universal macOS Rust slices', () => {
  const architectures = verifyUniversalMacBinary('/tmp/brightdesk_engine.node', () => ({
    status: 0,
    stdout: 'arm64 x86_64\n'
  }));
  assert.deepEqual(new Set(architectures), new Set(['arm64', 'x86_64']));
  assert.throws(
    () => verifyUniversalMacBinary('/tmp/brightdesk_engine.node', () => ({
      status: 0,
      stdout: 'arm64\n'
    })),
    /must contain both arm64 and x86_64/
  );
  assert.throws(
    () => verifyUniversalMacBinary('/tmp/brightdesk_engine.node', () => ({
      status: 1,
      stdout: '',
      stderr: 'lipo failed'
    })),
    /lipo -archs failed/
  );
});

for (const [platform, target, library] of [
  ['linux', 'x86_64-unknown-linux-gnu', 'libbrightdesk_engine.so'],
  ['win32', 'x86_64-pc-windows-msvc', 'brightdesk_engine.dll']
]) {
  test(`the ${platform} build takes the library it has just built, not an older one`, t => {
    const fs = require('node:fs');
    const path = require('node:path');
    const rootDir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'lists-native-'));
    t.after(() => fs.rmSync(rootDir, { recursive: true, force: true }));
    const write = (folder, words) => {
      fs.mkdirSync(folder, { recursive: true });
      fs.writeFileSync(path.join(folder, library), words.repeat(1024));
    };
    write(path.join(rootDir, 'rust', 'target', 'release'), 'old ');
    const spawnImpl = (command, args) => {
      assert.equal(command, 'cargo');
      write(path.join(rootDir, 'rust', 'target', args[args.indexOf('--target') + 1], 'release'), 'new ');
      return { status: 0 };
    };
    const built = require('../scripts/build-native').buildNative({ platform, arch: 'x64', rootDir, spawnImpl });
    assert.match(fs.readFileSync(built, 'utf8'), /^new /);
    assert.ok(fs.existsSync(path.join(rootDir, 'rust', 'target', target, 'release', library)));
  });
}
