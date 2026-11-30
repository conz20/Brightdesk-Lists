# Brightdesk Lists

<p align="center"><img src="assets/branding/mark.svg" width="82" height="82" alt="Brightdesk brand mark"><br><strong>Brightdesk</strong></p>
<p align="center"><img src="assets/branding/icons/lists.svg" width="112" height="112" alt="Brightdesk Lists product icon"></p>

<p align="center"><strong>Create structured lists to track projects, inventories and records.</strong></p>

<p align="center"><a href="https://raw.githubusercontent.com/connormolloy12/Brightdesk-Lists/main/assets/previews/lists.svg"><img src="assets/previews/lists.svg" width="100%" alt="Brightdesk Lists interface design"></a></p>

<p align="center"><sub>Select the interface image to open the full-size design.</sub></p>

> **Interface design artwork — not a screenshot.** This image shows the intended Brightdesk interface. It is not a capture from the running desktop build. A genuine product screenshot will be added after the current desktop build has been launched and its primary workflow verified.

## Desktop implementation

This repository contains the desktop source for Brightdesk Lists. Electron hosts the desktop interface, the product module is maintained in `src/lists-service.js`, and the professional visual system is loaded from `src/design-system.css`. The image above is interface design artwork rather than a captured product screenshot.

- [Desktop interface](src/index.html)
- [Brightdesk Lists feature module](src/lists-service.js)
- [Brightdesk visual system](src/design-system.css)
- [Interface integration tests](tests/lists-ui-integration.test.js)
- [Shared Brightdesk Suite](https://github.com/connormolloy12/Brightdesk-suite)

## Shared Brightdesk design standard

The product follows the [Brightdesk visual and interaction standard](https://github.com/connormolloy12/Brightdesk-suite/blob/main/docs/BRIGHTDESK_VISUAL_STANDARD.md) for branding, icon usage, layout, responsive behaviour and accessibility.



### Live interaction motion

The shared motion stylesheet now animates the entry of the document and product workspaces, the Get apps and Languages views, and native disclosure-panel content. Product buttons use the shared timing and easing scale while preserving the existing horizontal navigation hover treatment. Update checks and downloads show a decorative loading spinner beside the live status text; presentation mode uses the shared open/close overlay and closes immediately when reduced motion is requested.

## Shared motion foundation

This product bundles the canonical Brightdesk motion stylesheet locally at `src/motion.css`, loaded after `src/design-system.css`. Existing product controls use the shared fast timing and standard easing tokens (120 ms); the shared scale also defines 180 ms and 260 ms transitions. Reusable surface, interactive-control, overlay, progress and loading-indicator primitives are available for product-owned components.

The stylesheet is packaged with the desktop product and does not load from GitHub or another network service at runtime. The `prefers-reduced-motion: reduce` setting disables the shared transitions and spinner animation. Motion does not replace keyboard focus, accessibility semantics or component-specific state handling.

## Cross-platform consistency

The Windows, macOS and Linux editions use the same approved Brightdesk interface and supported product scope. Shared layout, typography, spacing, component states and navigation follow the [Brightdesk visual and interaction standard](https://github.com/connormolloy12/Brightdesk-suite/blob/main/docs/BRIGHTDESK_VISUAL_STANDARD.md). This product's original icon and approved accent remain the same on every operating system. Only operating-system integrations such as window controls, native file dialogs, keyboard conventions and package formats may adapt to platform conventions.

| Operating system | Configured package targets |
| --- | --- |
| Windows | x64 NSIS installer (.exe) |
| macOS | Universal disk image (.dmg), package installer (.pkg) and archive (.zip) |
| Linux | x64 AppImage (.AppImage) and Debian package (.deb) |

These are configured build targets, not confirmation that a package has passed its native build, installation, upgrade and removal checks. Each operating system must pass its own release verification before its download is described as available.

**Terms and first launch:** A valid acceptance of the current Brightdesk Terms and Conditions is required before the product opens. When no current acceptance record exists, a blocking agreement window is shown. Accept continues; declining or closing the window exits the product. This first-use gate is present in the product source for Windows, macOS and Linux. Follow any additional agreement shown by the native installer.

**Updates and removal:** The approved product version and feature scope must remain aligned across all operating systems. Update packages must come from the same tested release. Native installation and removal controls can differ by operating system, but the expected outcome is consistent: remove the product without silently deleting local project data. Do not claim update, upgrade or uninstall verification for an operating system until its native workflow has passed.

## Current first-use workflows

- Create, rename and delete separate lists.
- Add, edit and delete records with a title, status, priority, due date and notes.
- Add custom text, date and choice columns.
- Search across records, filter by status and sort by a selected column.
- Keep list data locally on the current device.

**Not included in this first version:** Shared editing, user permissions, attachments, automation, connected data sources and online forms.

## Implementation status

**Desktop source is committed to `main`.** This repository includes an Electron desktop shell, product modules, the shared visual system, Rust engine integration, build scripts and automated interface tests. The interface design image is not a screenshot from a running build. A platform desktop installer should only be described as ready after its build and verification checks pass.

## Design brief

See [docs/DESIGN_BRIEF.md](docs/DESIGN_BRIEF.md) for the screen designs, navigation and acceptance targets.

## Related project

[Brightdesk Office Suite](https://github.com/connormolloy12/Brightdesk-suite)

## Documentation freshness

The root README is maintained alongside the product, not as an end-of-project task. Every pull request that changes application code, tests, UI, design assets, screenshots, icons, configuration, dependencies, packaging, or build/release workflows must also update this README in the same pull request. Keep feature status, screenshots and visual references, application icons, setup/build instructions, platform compatibility, and repository links aligned with the latest verified implementation. Describe planned or untested functionality as planned, never as completed. The **README freshness** GitHub Actions check requires a root `README.md` update whenever a pull request or direct push to `main` changes a non-Markdown file; a passing check confirms inclusion, while reviewers remain responsible for checking factual accuracy and current visuals.

## Licence and project identity

Brightdesk Lists source code is licensed under the standard MIT License in [LICENSE](LICENSE). MIT permits use, modification and redistribution of covered code, including commercial use and sale, provided the required notices are retained. Official Brightdesk downloads remain free of charge; that distribution policy does not narrow the MIT rights already granted.

MIT does not grant a general right to present a modified build as an official Brightdesk release or to use Brightdesk branding misleadingly. Third-party dependencies, fonts and other bundled resources retain their own terms; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). The portfolio-wide [licensing and brand standard](https://github.com/conz20/Brightdesk-suite/blob/main/docs/LICENSING_AND_BRAND_STANDARD.md) and [official release identity policy](https://github.com/conz20/Brightdesk-suite/blob/main/BRAND-AND-RELEASE-IDENTITY.md) explain those boundaries.

## Renderer brand asset

The desktop renderer uses `src/assets/brand/brightdesk-mark.svg` for the sidebar brand image and SVG favicon. This local copy is taken from the existing `assets/branding/mark.svg` and is included in the packaged application by the existing `src/**/*` file rule. App Centre product preview artwork remains in `src/assets/apps/`. No remote image host or runtime asset download is used.


## Local product icon assets

The App Centre and product navigation use the original Brightdesk SVG icons bundled under `src/assets/product-icons/`. The shared lookup in `src/app-icons.js` maps all ten customer products to their artwork, including the Decks and Workspace icons used by the internal `slides` and `loop` app IDs. Icons load from the installed application; no remote icon requests or external asset service are required.

The icon files are covered by the product-icon regression tests and included by the existing `src/**/*` desktop packaging rule.

## Individual product window navigation

When Lists is launched in its own product window, it uses the shared 232 px expanded / 76 px compact navigation shell with an accessible collapse/expand control. The six contextual workspace panes (To Do, Lists, Forms, Planner, Database and Workspace) use separate 192 px desktop navigation columns and stack above their content at 760 px and below. Long work areas remain vertically reachable inside the fixed-height product window. Compact navigation preserves the customer Help link as an icon-only item when the separate Help link is integrated.
## CI and runner policy

The automated product-quality and README freshness checks run on GitHub-hosted Ubuntu runners. Self-hosted runners and an owner's personal computer are not authorised. If this private repository's included GitHub Actions capacity is unavailable, validation must wait until included capacity returns; paid overages must not be enabled.
