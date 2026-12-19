# Brightdesk Lists — Offline-First and Rust Implementation Status

**Repository:** `Brightdesk-Lists`  
**Scope:** This standalone application only. Brightdesk Suite is separate.  
**Current overall state:** **Not yet evidenced**.

## Rust native support inventory

A Rust Cargo workspace, N-API 8 `brightdesk-engine`, `src/rust-engine.js`, JavaScript fallback, preload/main-process IPC, native build script and `rust:*` package scripts are already present. Current exports include source chunking/analysis and embedding-vector normalisation/similarity/ranking. The local Rust crate and exposed IPC exist; actual use in a customer-facing Lists workflow and measured performance benefit are not yet evidenced.

**Candidate workload to profile:** Profile local bulk record sorting/filtering, search result preparation and large list transformations. Reuse the current engine or add only a narrowly justified function; connect it to the real Lists workflow while preserving its API and JS fallback. Do not make a remote embedding provider or remote AI part of this work.

Required outcome:
- Validate that the native N-API module loads in the packaged app on each supported platform.
- Exercise a real Lists workload through the Rust path. An IPC export or an exposed API alone is not sufficient evidence of integration.
- Benchmark Rust against the JavaScript fallback on identical synthetic local lists, including large-data latency and memory.
- Keep native calls bounded and input-validated. Any native load failure must fall back to compatible JavaScript without blocking core Lists operations.
- Rust must not call external providers or access the network. Keep any future embedding provider local-only for this task.

## Offline-first acceptance record

| Requirement | Status | Evidence / commit |
| --- | --- | --- |
| Clean offline installation and first launch | Not yet evidenced | Outstanding |
| Create, edit, save, close and reopen local lists | Not yet evidenced | Outstanding |
| Product workflow: columns, records, sorting, filtering, views and local search | Not yet evidenced | Outstanding |
| Local import/export and bulk processing | Not yet evidenced | Outstanding |
| Interrupted-save and recovery behaviour | Not yet evidenced | Outstanding |
| Local workflow continues during loss of connectivity | Not yet evidenced | Outstanding |
| Optional update/language-resource failure affects only that feature | Not yet evidenced | Outstanding |
| Approved optional functionality returns without app restart | Not yet evidenced | Outstanding |
| Outbound destinations limited to approved official update/resource hosts | Not yet evidenced | Outstanding |
| No records, filenames or paths leave the device | Not yet evidenced | Outstanding |
| Installed fonts/dictionaries/language resources work offline | Not yet evidenced | Outstanding |
| Local migration and existing-record preservation offline | Not yet evidenced | Outstanding |
| Rust native module loads and serves a real Lists workflow | Not yet evidenced | Outstanding |
| JavaScript fallback parity and native-load failure handling | Not yet evidenced | Outstanding |
| Rust format, Clippy, Cargo tests and Node/N-API integration tests | Not yet evidenced | Outstanding |
| Windows packaged native runtime verification | Not yet evidenced | Outstanding |
| macOS packaged native runtime verification | Not yet evidenced | Outstanding |
| Linux packaged native runtime verification | Not yet evidenced | Outstanding |

## Evidence format

Record repository, full commit SHA, build/version, OS/version/architecture, network isolation method, test procedure, pass/fail, synthetic-data benchmark and CI/report links. Do not include customer records or private paths in logs.

A Rust crate, IPC handler or passing Cargo unit test alone does not prove Lists uses Rust in a real workflow.
