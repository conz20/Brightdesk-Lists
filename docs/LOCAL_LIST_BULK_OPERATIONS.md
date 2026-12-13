# Local list bulk operations

> **Status:** Product implementation brief. Listed behaviour remains subject to implementation and tests.

## Scope

Brightdesk Lists owns list schemas, columns, item records, views, filters and bulk-edit semantics. Shared local processing may provide safe import inspection and recoverable background-work metadata.

## Required behaviour

- Start imports only from a user-selected local file.
- Detect format from content and validate size, row count, column count, nesting and decompression limits.
- Preview detected columns, inferred types and duplicate handling before changes are committed.
- Apply bulk edits as an undoable or recoverable operation where the product model permits.
- Process large imports and exports away from the renderer's main thread; show stage and progress.
- Support cancellation before commit. A cancelled or failed operation must not leave half-applied record changes.
- Write exports to a temporary file, verify completion and only then replace the requested destination.
- Keep external links inert; do not download their targets as part of an import.

## Ownership

Lists owns list records, validation, undo and user-visible progress. Common Libraries owns only neutral job and metadata contracts. Engine may supply native signature and media inspection where needed.

## Acceptance checks

Test duplicate rows, invalid headers, oversized files, formula-like text, import preview, rollback, cancellation, progress accuracy, export stability and reopen of the resulting file.