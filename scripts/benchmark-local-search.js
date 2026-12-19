#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const { performance } = require('node:perf_hooks');
const { searchTextMatches, engineInfo } = require('./rust-engine');
const { createJavaScriptFallback } = require('../src/rust-engine-fallback');

const nativeInfo = engineInfo();
if (process.env.BRIGHTDESK_REQUIRE_NATIVE_ENGINE === '1' && nativeInfo.native !== true) {
  throw new Error('The local-search benchmark requires the native Rust engine.');
}

const fallback = createJavaScriptFallback();
const recordCount = 3_000;
const fields = [];
for (let index = 0; index < recordCount; index += 1) {
  fields.push(`Customer ${index} contact and account owner ${index}; project forecast ${index}.`);
  fields.push(`customer-${index}@example.test; local reference ${index}; active account.`);
  fields.push(`Account status ${index % 2 === 0 ? 'active' : 'review'}; contact notes ${index}; renewal planning.`);
}

const sourceBytes = fields.reduce((total, value) => total + Buffer.byteLength(value, 'utf8'), 0);
if (fields.length > 10_000 || sourceBytes > 8 * 1024 * 1024) {
  throw new Error('The local Lists search benchmark fixture exceeds native bounds.');
}

function measure(search, iterations = 9) {
  search('customer', fields);
  const samplesMs = [];
  let lastResult = [];
  for (let index = 0; index < iterations; index += 1) {
    const started = performance.now();
    lastResult = search('customer', fields);
    samplesMs.push(performance.now() - started);
  }
  samplesMs.sort((left, right) => left - right);
  return {
    medianMs: Number(samplesMs[Math.floor(samplesMs.length / 2)].toFixed(3)),
    samplesMs: samplesMs.map(value => Number(value.toFixed(3))),
    resultCount: lastResult.length
  };
}

const expected = fallback.searchTextMatches('customer', fields);
const actual = searchTextMatches('customer', fields);
assert.deepEqual(actual, expected, 'Rust and JavaScript local-search results must match exactly.');

const javascript = measure(fallback.searchTextMatches);
const rust = measure(searchTextMatches);
const result = {
  benchmark: 'Brightdesk Lists local record text search',
  engine: nativeInfo.engine,
  native: nativeInfo.native === true,
  records: recordCount,
  textFields: fields.length,
  sourceBytes,
  javascript,
  rust,
  speedupRatio: Number((javascript.medianMs / rust.medianMs).toFixed(2)),
  rustFaster: rust.medianMs < javascript.medianMs,
  parity: true
};

console.log(JSON.stringify(result, null, 2));
if (process.env.BRIGHTDESK_REQUIRE_NATIVE_ENGINE === '1' && !result.rustFaster) {
  throw new Error('The Rust local record-search path did not demonstrate a repeatable median speed benefit over the JavaScript fallback.');
}
