#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const MANIFEST = path.join(ROOT, 'rust', 'Cargo.toml');
const NATIVE_NAMES = Object.freeze({
  win32: 'brightdesk_engine.dll',
  darwin: 'libbrightdesk_engine.dylib',
  linux: 'libbrightdesk_engine.so'
});

function getPlatformPlan(platform = process.platform, arch = process.arch) {
  if (!Object.hasOwn(NATIVE_NAMES, platform)) {
    throw new Error('Brightdesk Lists Rust support is available on Windows, macOS and Linux only.');
  }
  if (arch !== 'x64' && !(platform === 'darwin' && arch === 'arm64')) {
    throw new Error('Brightdesk Lists currently supports Windows/Linux x64 and universal macOS (arm64 + x86_64).');
  }
  if (platform === 'darwin') {
    return {
      library: NATIVE_NAMES.darwin,
      targets: ['aarch64-apple-darwin', 'x86_64-apple-darwin'],
      universal: true
    };
  }
  return {
    library: NATIVE_NAMES[platform],
    targets: [platform === 'win32' ? 'x86_64-pc-windows-msvc' : 'x86_64-unknown-linux-gnu'],
    universal: false
  };
}

function run(command, args, options = {}) {
  const result = (options.spawnImpl || spawnSync)(command, args, {
    cwd: options.cwd || ROOT,
    stdio: options.stdio || 'inherit',
    encoding: options.encoding,
    shell: options.shell ?? process.platform === 'win32',
    env: options.env || process.env
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(command + ' failed with exit code ' + String(result.status ?? 1));
  }
  return result;
}

function verifyUniversalMacBinary(binaryPath, spawnImpl = spawnSync) {
  const result = spawnImpl('lipo', ['-archs', binaryPath], {
    encoding: 'utf8',
    shell: false
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error('lipo -archs failed with exit code ' + String(result.status ?? 1));
  }
  const architectures = new Set(String(result.stdout || '').trim().split(/\s+/).filter(Boolean));
  if (!architectures.has('arm64') || !architectures.has('x86_64')) {
    throw new Error('The Brightdesk Lists macOS Rust module must contain both arm64 and x86_64 architectures.');
  }
  return [...architectures];
}

function buildNative({
  platform = process.platform,
  arch = process.arch,
  rootDir = ROOT,
  spawnImpl = spawnSync
} = {}) {
  const plan = getPlatformPlan(platform, arch);
  const root = path.resolve(rootDir);
  const manifest = path.join(root, 'rust', 'Cargo.toml');
  const outputDir = path.join(root, 'native');
  const destination = path.join(outputDir, 'brightdesk_engine.node');
  fs.mkdirSync(outputDir, { recursive: true });

  // Cargo keeps each target in a folder of its own. The plain release folder can hold an older library.
  const libraryPath = target => path.join(
    root,
    'rust',
    'target',
    target,
    'release',
    plan.library
  );

  if (plan.universal) {
    run('rustup', ['target', 'add', ...plan.targets], { cwd: root, spawnImpl });
    const libraries = [];
    for (const target of plan.targets) {
      run('cargo', [
        'build', '--manifest-path', manifest, '--workspace',
        '--release', '--locked', '--target', target
      ], { cwd: root, spawnImpl });
      const library = libraryPath(target);
      if (!fs.existsSync(library)) {
        throw new Error('Rust did not produce the macOS native library for ' + target + ': ' + library);
      }
      libraries.push(library);
    }
    run('xcrun', ['lipo', '-create', ...libraries, '-output', destination], { cwd: root, spawnImpl });
    verifyUniversalMacBinary(destination, spawnImpl);
  } else {
    run('cargo', [
      'build', '--manifest-path', manifest, '--workspace',
      '--release', '--locked', '--target', plan.targets[0]
    ], { cwd: root, spawnImpl });
    const library = libraryPath(plan.targets[0]);
    if (!fs.existsSync(library)) {
      throw new Error('Rust did not produce the native library: ' + library);
    }
    fs.copyFileSync(library, destination);
  }

  const stat = fs.statSync(destination);
  if (!stat.isFile() || stat.size < 1024) {
    throw new Error('The Brightdesk Lists native module is missing or unexpectedly small.');
  }
  process.stdout.write('Built Brightdesk Lists Rust native module: ' + destination + '\n');
  return destination;
}

if (require.main === module) {
  try {
    buildNative();
  } catch (error) {
    process.stderr.write('Brightdesk Lists native build failed: ' + error.message + '\n');
    process.exitCode = 1;
  }
}

module.exports = {
  NATIVE_NAMES,
  getPlatformPlan,
  verifyUniversalMacBinary,
  buildNative
};
