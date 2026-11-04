# Brightdesk Lists

<p align="center"><img src="assets/branding/mark.svg" width="82" height="82" alt="Brightdesk brand mark"><br><strong>brightdesk</strong></p>
<p align="center"><img src="assets/branding/icons/lists.svg" width="112" height="112" alt="Brightdesk Lists icon"></p>

<p align="center"><strong>Create structured lists to track projects, inventories and records.</strong></p>

<p align="center"><a href="https://raw.githubusercontent.com/connormolloy12/Brightdesk-Lists/main/assets/previews/lists.svg"><img src="assets/previews/lists.svg" width="100%" alt="Brightdesk Lists workspace design preview"></a></p>

<p align="center"><sub>Select the preview to open the full-size artwork.</sub></p>

> **Visual example:** This is the proposed Brightdesk Lists experience. It is a design concept, not a screenshot of a finished application.

## Standalone implementation

This repository contains the runnable standalone desktop application source, with its own product identity and startup configuration. The actual workspace is rendered by the application code. The preview artwork above remains a design concept, not a captured screenshot.

- [Desktop application shell](src/index.html)
- [Product module](src/lists-service.js)
- [Professional design system](src/design-system.css)
- [UI integration tests](tests/lists-ui-integration.test.js)
- [Shared Brightdesk Suite](https://github.com/connormolloy12/Brightdesk-suite)

## Shared Brightdesk design standard

This product follows the [Brightdesk visual and interaction standard](https://github.com/connormolloy12/Brightdesk-suite/blob/main/docs/BRIGHTDESK_VISUAL_STANDARD.md) for branding, icon usage, layout, responsive behaviour and accessibility.

## Product experience

Brightdesk Lists is a local-first place to organise projects, inventories, contacts and other records. Each list can have its own columns, filters and status values.

## Product capabilities

- Create and manage multiple lists.
- Add custom columns and records.
- Search, filter and sort lists.
- Export data and keep records on this device.
- Use a consistent three-dot menu for list actions and settings.

## Implementation status

<badge>Repository scaffold</badge>

This repository contains the standalone desktop application, app modules, shared Rust engine integration, package configuration and automated UI tests. The README preview remains concept artwork; the actual interface is rendered by the application source.

## Design brief

See [docs/DESIGN_BRIEF.md](docs/DESIGN_BRIEF.md) for the planned screens, navigation and acceptance targets.

## Related project

[Brightdesk Office Suite](https://github.com/connormolloy12/Brightdesk-suite)
