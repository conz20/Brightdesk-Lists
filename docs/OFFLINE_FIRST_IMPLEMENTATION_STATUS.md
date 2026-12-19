# Brightdesk Lists offline-first implementation status

**Status:** In progress — implementation and tests are on a focused application branch.  
**Scope:** Brightdesk Lists only. This record does not cover Brightdesk Suite or other applications.

## Local Rust workload

The existing shared Rust engine now includes a bounded `searchTextMatches` operation for large local Lists record searches. The renderer uses it only for sufficiently large ASCII-only searches and only when the native engine reports `native: true`. The existing JavaScript `filterItems` path remains the fallback for small, non-ASCII, oversized, or native-unavailable searches.

The native IPC handler is restricted to the main application window and enforces the query length, ASCII, field-count and total-input-byte limits before invoking Rust. Results are mapped back to local item IDs; existing status filtering and sorting remain in the Lists service. The operation does not access the network.

## Verification added

- Rust unit tests for stable, case-insensitive matches and rejected oversized/non-ASCII input.
- JavaScript fallback tests for parity and safe rejection.
- Service tests for matching searchable record fields and preserving status filters.
- UI integration tests for large-list thresholding, cache invalidation and the JavaScript fallback.
- CI benchmark comparing Rust against the JavaScript fallback over a synthetic 3,000-record / 9,000-field local fixture. Native Rust is required for this benchmark in CI and the run must show exact result parity and a lower median execution time.

## Current verification state

No test result is claimed by this document. The focused PR must pass its Rust formatting, Clippy, Cargo, native Node tests and benchmark workflow before the implementation is considered verified. The packaged application must also be checked on Windows, macOS and Linux.

Full offline acceptance remains outstanding: clean offline first launch, local create/edit/save/reopen/recovery, network allowlist and customer-content non-egress, disconnect/reconnect behaviour, and installed-resource fallback must still be evidenced for all required platforms.

## Scope guard

Do not add a remote search service, remote embeddings, server-side indexing, cloud sync, collaboration, telemetry or any customer-content upload. Do not change unrelated Lists features, toolchains or other repositories.
