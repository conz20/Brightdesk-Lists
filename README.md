# Brightdesk Lists

<p align="center"><img src="assets/branding/mark.svg" width="82" height="82" alt="Brightdesk brand mark"><br><strong>brightdesk</strong></p>
<p align="center"><img src="assets/branding/icons/lists.svg" width="112" height="112" alt="Brightdesk Lists icon"></p>

<p align="center"><strong>Create structured lists to track projects, inventories and records.</strong></p>

<p align="center"><a href="https://raw.githubusercontent.com/connormolloy12/Brightdesk-Lists/main/assets/previews/lists.svg"><img src="assets/previews/lists.svg" width="100%" alt="Brightdesk Lists workspace design preview"></a></p>

<p align="center"><sub>Select the preview to open the full-size artwork.</sub></p>

> **Visual example:** This is the proposed Brightdesk Lists experience. It is a design concept, not a screenshot of a finished application.

## Live implementation in Brightdesk Suite

The working version of this app is currently integrated into the [Brightdesk Office Suite](https://github.com/connormolloy12/Brightdesk-suite). Its app module and UI integration checks are maintained there; the shared runtime styling is in [the suite stylesheet](https://github.com/connormolloy12/Brightdesk-suite/blob/main/src/styles.css).

- [Lists service](https://github.com/connormolloy12/Brightdesk-suite/blob/main/src/lists-service.js)
- [Lists UI integration tests](https://github.com/connormolloy12/Brightdesk-suite/blob/main/tests/lists-ui-integration.test.js)

**Standalone status:** this repository is still a design and documentation scaffold. The preview above describes the intended standalone workspace; it is not a screenshot of this repository running as a separate app. The visual experience is implemented in the suite until the standalone app source is published here.

## Shared Brightdesk design standard

The planned product follows the [Brightdesk visual and interaction standard](https://github.com/connormolloy12/Brightdesk-suite/blob/main/docs/BRIGHTDESK_VISUAL_STANDARD.md) for branding, icon usage, layout, responsive behaviour and accessibility.

## Product experience

Brightdesk Lists is planned as a local-first place to organise projects, inventories, contacts and other records. Each list can have its own columns, filters and status values.

## Planned capabilities

- Create and manage multiple lists.
- Add custom columns and records.
- Search, filter and sort lists.
- Export data and keep records on this device.
- Use a consistent three-dot menu for list actions and settings.

## Implementation status

<badge>Repository scaffold</badge>

This repository currently contains the product brief and visual assets only. The runnable application source, package manifest, tests and desktop installers have not yet been added. Do not treat the concept preview as a working app.

## Design brief

See [docs/DESIGN_BRIEF.md](docs/DESIGN_BRIEF.md) for the planned screens, navigation and acceptance targets.

## Related project

[Brightdesk Office Suite](https://github.com/connormolloy12/Brightdesk-suite)
