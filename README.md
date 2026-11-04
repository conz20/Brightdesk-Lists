# Brightdesk Lists

<p align="center"><img src="assets/branding/mark.svg" width="76" height="76" alt="Brightdesk mark"></p>
<p align="center"><img src="assets/branding/icons/lists.svg" width="112" height="112" alt="Brightdesk Lists icon"></p>

<p align="center"><strong>Create structured lists to track projects, inventories and records.</strong></p>

<p align="center"><a href="https://raw.githubusercontent.com/connormolloy12/Brightdesk-Lists/main/assets/previews/lists.svg"><img src="assets/previews/lists.svg" width="100%" alt="Brightdesk Lists design preview"></a></p>

> **Preview note:** This artwork shows the intended visual direction. It is not a screenshot of the running software.

## Product

Brightdesk Lists is part of Brightdesk Office Suite. This repository contains the product-specific desktop edition and uses the shared Brightdesk engine. It opens directly into Brightdesk Lists; product switching is disabled.

## What you can do

- Create and manage multiple lists.
- Add custom text, date and choice columns.
- Add, edit, search, filter and sort records.
- Track status and keep your work stored locally.
- Use the familiar Brightdesk layout and accessible controls.

## Development

Use Node.js **24.22.2**.

```sh
npm ci
npm run check:node
npm test
npm run rust:check
```

## Build desktop installers

Run the matching command on the target operating system:

```sh
npm run dist:win
npm run verify:desktop:win

npm run dist:mac
npm run verify:desktop:mac

npm run dist:linux
npm run verify:desktop:linux
```

The desktop build includes the Brightdesk Rust Node-API 8 engine. Rust formatting, Clippy, Cargo tests, native compilation and native integration tests must pass before a platform is considered verified. A JavaScript fallback keeps normal development startup available when the native module has not yet been built.

## Design brief

See [docs/DESIGN_BRIEF.md](docs/DESIGN_BRIEF.md) and the [shared Brightdesk visual standard](https://github.com/connormolloy12/Brightdesk-suite/blob/main/docs/BRIGHTDESK_VISUAL_STANDARD.md).

## Release status

Version **0.1.0** is the first-release development line. No download is advertised until the relevant platform build, checksum verification and release approval have completed.

## Related project

[Brightdesk Office Suite](https://github.com/connormolloy12/Brightdesk-suite) brings all ten approved Brightdesk products together.

## Identity and licence

Brightdesk is independent and is not affiliated with Microsoft. The source is provided under the MIT licence, with third-party notices included in the repository.
