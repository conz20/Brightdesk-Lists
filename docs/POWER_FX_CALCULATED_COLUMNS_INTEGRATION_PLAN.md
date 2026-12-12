# Brightdesk Lists — local calculated-column integration plan

## Current product boundary

Brightdesk Lists stores local lists, user-defined columns and record values. The current column types are text, date and choice. The default columns include title, status, priority, due date and notes. Brightdesk Lists supports local search and sorting.

Calculated columns and cross-list relationships are not current features. The existing item and column schema must remain backward compatible.

## Microsoft source already preserved

- Fluent UI Web Components 3.2.6: selected MIT-licensed UI source snapshot, not yet loaded by the renderer.
- Microsoft Power Fx: MIT-licensed C#/.NET source snapshot; not connected to Brightdesk Lists.
- Exact provenance and licensing are documented in the vendor source folders and [Microsoft source import map](MICROSOFT_SOURCE_IMPORT_MAP.md).

Complete the local FAST/Fluent UI dependency bundle and offline packaging before using any imported component at runtime.

## Proposed first feature: calculated columns

A future calculated column should evaluate one expression per record using values from that record only.

Potential uses:
- Concatenate text fields.
- Perform numeric/date calculations.
- Derive a status label from other fields.
- Validate record values with a readable result.

Keep the first version deliberately small:
- Same-record references only.
- No cross-list joins, remote data, user/account lookup or external connectors.
- Read-only computed result; no direct editing of the derived cell.
- Deterministic, side-effect-free functions from an approved Brightdesk function list.
- Explicit type conversion/error rules for empty and invalid data.
- Bounded expression length, nesting, operations and evaluation time.
- Preserve formulas separately from literal field values in Brightdesk's local project schema.
- Keep search, sort, CSV export and import behaviour well-defined for calculated results.

## Power Fx integration boundary

Power Fx is C#/.NET source and is not callable directly from the Electron/Node renderer. Before considering it:
1. Inspect exact project dependencies, package versions and all third-party licences.
2. Build a minimal local-only prototype in a separate Brightdesk Engine adapter.
3. Confirm cross-platform self-contained packaging, NativeAOT compatibility, startup and binary size experimentally.
4. Use a versioned, bounded interface that passes one record's approved column values and receives typed results/errors.
5. Exclude all Power Platform connectors, Dataverse, network APIs, authentication and custom connector functions.
6. If .NET packaging is not practical, keep Power Fx as reference and build a smaller Brightdesk-owned deterministic formula evaluator.

Do not require customers to install .NET, and do not download runtimes or evaluate formulas remotely.

## Fluent UI controls

Use selected Fluent UI controls for local table actions, field forms, buttons and dialogs after their full dependency closure is bundled. Keep Brightdesk's list model, state management, accessibility semantics, sorting, search and local storage independent of the component library.

## Verification gates

- Old list data loads and saves unchanged.
- New calculated columns preserve their formulas and evaluate against the correct record only.
- Test missing/renamed fields, empty values, date/time zones, numeric overflow, invalid types and circular references.
- Verify deterministic recomputation and no mutation of source field values.
- Test filtering, sorting and CSV export with calculated results.
- Run offline packaged tests on Windows, macOS and Linux.
- Record the selected dependency/license closure for the Power Fx host or Brightdesk-owned evaluator.

## Current status

**Source snapshots only; no expression engine or Fluent UI runtime integration is complete.** The existing list service and saved local list schema remain unchanged. This plan records a future calculated-column direction and the checks required before adopting Power Fx.