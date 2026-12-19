import test from "node:test";
import assert from "node:assert/strict";
import { engineInfo, normalizeEmbedding, cosineSimilarity, rankEmbeddings, chunkSource, analyzeSource, searchTextMatches } from "../scripts/rust-engine.mjs";
test("loads the native engine or a compatible JavaScript fallback", () => {
  const info = engineInfo();
  assert.ok(info.native === true || info.fallback === true);
  assert.equal(typeof info.engine, "string");
  if (process.env.BRIGHTDESK_REQUIRE_NATIVE_ENGINE === "1") {
    assert.equal(info.native, true);
    assert.equal(info.nodeApiVersion, 8);
    assert.ok(info.capabilities.includes("vector-ranking"));
    assert.ok(info.capabilities.includes("local-record-search"));
  }
});
test("normalizes vectors and rejects zero vectors",()=>{const v=normalizeEmbedding([3,4]);assert.ok(Math.abs(v[0]-0.6)<1e-10);assert.throws(()=>normalizeEmbedding([0,0]),/non-zero/i);});
test("ranks candidate embeddings",()=>{assert.equal(cosineSimilarity([1,0],[2,0]),1);assert.deepEqual(rankEmbeddings([1,0],[[0,1],[1,0],[2,0]]).map(x=>x.index),[1,2,0]);});
test("chunks Unicode and analyses source",()=>{const s="🦀".repeat(100),c=chunkSource(s,128);assert.ok(c.every(x=>Buffer.byteLength(x)<=128));assert.equal(c.join(""),s);assert.equal(analyzeSource("one two\nthree").tokenCount,3);});

test("native local record search returns stable field indices case-insensitively", () => {
  assert.deepEqual(searchTextMatches("contact", ["Taylor is a contact", "meeting notes", "CONTACTS"]), [0, 2]);
});
test("native local record search rejects unsafe sizes and non-ASCII input", () => {
  assert.throws(() => searchTextMatches("é", ["contact"]), /ASCII/i);
  assert.throws(() => searchTextMatches("x".repeat(257), ["x"]), /256/i);
  assert.throws(() => searchTextMatches("x", ["é"]), /ASCII/i);
  assert.throws(() => searchTextMatches("x", ["x".repeat(8 * 1024 * 1024 + 1)]), /8 MiB/i);
  assert.throws(() => searchTextMatches("x", Array(10_001).fill("x")), /too many/i);
});

import { readFileSync } from "node:fs";
const mainProcessSource = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
test("registers each native engine import and IPC handler exactly once", () => {
  const importText = "const nativeEngine = require('./rust-engine');";
  const handlerText = "ipcMain.handle('native:engine-info'";
  const searchHandlerText = "ipcMain.handle('native:search-text-matches'";
  assert.equal(mainProcessSource.split(importText).length - 1, 1);
  assert.equal(mainProcessSource.split(handlerText).length - 1, 1);
  assert.equal(mainProcessSource.split(searchHandlerText).length - 1, 1);
});

import fallbackModule from "../src/rust-engine-fallback.js";
const { createJavaScriptFallback } = fallbackModule;

test("JavaScript fallback matches the native engine's core contract", () => {
  const fallback = createJavaScriptFallback();
  const info = fallback.engineInfo();
  assert.equal(info.engine, "Brightdesk JavaScript Fallback");
  assert.equal(info.native, false);
  assert.equal(info.nodeApiVersion, 0);

  assert.deepEqual(fallback.searchTextMatches("contact", ["Taylor is a contact", "meeting notes", "CONTACTS"]), [0, 2]);
  assert.throws(() => fallback.searchTextMatches("é", ["contact"]), /ASCII/i);

  assert.deepEqual(fallback.analyzeSource("one two\nthree"), {
    bytes: 13,
    lines: 2,
    tokenCount: 3
  });
  assert.deepEqual(fallback.normalizeEmbedding([3, 4]), [0.6, 0.8]);
  assert.equal(fallback.cosineSimilarity([1, 0], [2, 0]), 1);
  assert.deepEqual(
    fallback.rankEmbeddings([1, 0], [[0, 1], [1, 0], [2, 0]]).map(item => item.index),
    [1, 2, 0]
  );
});

test("JavaScript fallback chunks Unicode within the byte limit", () => {
  const fallback = createJavaScriptFallback();
  const source = "🦀".repeat(100);
  const chunks = fallback.chunkSource(source, 128);
  assert.ok(chunks.every(chunk => Buffer.byteLength(chunk) <= 128));
  assert.equal(chunks.join(""), source);
});

test("JavaScript fallback rejects unsafe vector and chunk inputs", () => {
  const fallback = createJavaScriptFallback();
  assert.throws(() => fallback.normalizeEmbedding([0, 0]), /non-zero/i);
  assert.throws(() => fallback.normalizeEmbedding([Number.NaN]), /finite/i);
  assert.throws(() => fallback.cosineSimilarity([1], [1, 2]), /matching dimensions/i);
  assert.throws(() => fallback.chunkSource("text", 64), /between 128 and 16000/i);
});


const productBuilderConfig = readFileSync(
  new URL("../electron-builder.app.config.js", import.meta.url),
  "utf8"
);
test("desktop installer includes and unpacks the native Rust addon", () => {
  assert.ok(productBuilderConfig.includes("'native/brightdesk_engine.node'"));
  assert.ok(productBuilderConfig.includes("asarUnpack: ['native/brightdesk_engine.node']"));
});


const rustWorkflowSource = readFileSync(
  new URL("../.github/workflows/quality.yml", import.meta.url),
  "utf8"
);
test("product quality workflow builds Rust before requiring the native engine in tests", () => {
  assert.ok(rustWorkflowSource.includes("actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1"));
  assert.ok(rustWorkflowSource.includes("actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce"));
  assert.ok(rustWorkflowSource.includes("toolchain: 1.100.1"));
  assert.ok(rustWorkflowSource.includes("npm run rust:check"));
  assert.ok(rustWorkflowSource.includes('BRIGHTDESK_REQUIRE_NATIVE_ENGINE: "1"'));
  assert.ok(rustWorkflowSource.includes("run: npm test"));
});

test("local Rust search IPC is main-window-only and size-bounded before native execution", () => {
  const start = mainProcessSource.indexOf("ipcMain.handle('native:search-text-matches'");
  const end = mainProcessSource.indexOf("\n});", start);
  assert.ok(start >= 0 && end > start);
  const handler = mainProcessSource.slice(start, end);
  assert.ok(handler.includes("senderIsMain(event)"));
  assert.ok(handler.includes("Buffer.byteLength(query, 'utf8') > 256"));
  assert.ok(handler.includes("candidates.length > 10_000"));
  assert.ok(handler.includes("totalBytes > 8 * 1024 * 1024"));
  assert.ok(handler.includes("nativeEngine.searchTextMatches(query, candidates)"));
});

test("PR installer matrix loads the packaged Lists native addon and exercises local search", () => {
  const workflow = readFileSync(new URL("../.github/workflows/product-installers.yml", import.meta.url), "utf8");
  const verifier = readFileSync(new URL("../scripts/verify-packaged-native-engine.js", import.meta.url), "utf8");
  assert.ok(workflow.includes("github.event_name == 'pull_request'"));
  assert.ok(workflow.includes("node scripts/verify-packaged-native-engine.js ${{ matrix.platform }}"));
  assert.ok(verifier.includes("app.asar.unpacked"));
  assert.ok(verifier.includes("addon.searchTextMatches('contact'"));
  assert.ok(verifier.includes("local-record-search"));
});
