import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { engineInfo, searchTextMatchesPacked } from "./rust-engine.mjs";
import fallbackModule from "../src/rust-engine-fallback.js";

const fallback = fallbackModule.createJavaScriptFallback();
const nativeInfo = engineInfo();
if (nativeInfo.native !== true) {
  throw new Error("The Lists local-search benchmark requires the compiled Rust native engine.");
}
const recordCount = 3_000;
const fields = [];
for (let index = 0; index < recordCount; index += 1) {
  fields.push((`Customer ${index} contact; local list record details. `).repeat(16));
  fields.push((`customer-${index}@example.test; owner and account reference. `).repeat(16));
  fields.push((`Account status: ${index % 2 === 0 ? "active" : "review"}; local record ${index}. `).repeat(16));
}
const sourceBytes = fields.reduce((total, value) => total + Buffer.byteLength(value, "utf8"), 0);
if (fields.length > 10_000 || sourceBytes > 8 * 1024 * 1024) {
  throw new Error("The local Lists search benchmark fixture exceeds native bounds.");
}

function rustPackedSearch(query, values) {
  return searchTextMatchesPacked(query, values.join(String.fromCharCode(0)));
}

function measure(fn, iterations = 7) {
  fn("customer", fields);
  const samplesMs = [];
  let lastResult = [];
  for (let index = 0; index < iterations; index += 1) {
    const started = performance.now();
    lastResult = fn("customer", fields);
    samplesMs.push(performance.now() - started);
  }
  samplesMs.sort((left, right) => left - right);
  return {
    medianMs: Number(samplesMs[Math.floor(samplesMs.length / 2)].toFixed(2)),
    samplesMs: samplesMs.map(value => Number(value.toFixed(2))),
    resultCount: lastResult.length
  };
}

const expected = fallback.searchTextMatches("customer", fields);
const actual = rustPackedSearch("customer", fields);
assert.deepEqual(actual, expected, "Rust and JavaScript local record search must return identical matches.");

const javascript = measure(fallback.searchTextMatches);
const rust = measure(rustPackedSearch);
console.log(JSON.stringify({
  benchmark: "Brightdesk Lists local record text search",
  nativeEngine: nativeInfo.engine,
  records: recordCount,
  textFields: fields.length,
  sourceBytes,
  javascript,
  rust,
  speedupRatio: Number((javascript.medianMs / rust.medianMs).toFixed(2)),
  rustFaster: rust.medianMs < javascript.medianMs,
  parity: true
}, null, 2));
