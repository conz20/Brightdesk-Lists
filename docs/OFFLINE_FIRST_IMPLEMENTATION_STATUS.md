# Brightdesk Lists — Offline-First and Rust Implementation Status

**Repository:** `Brightdesk-Lists`  
**Scope:** This standalone application only. Brightdesk Suite is separate.  
**Current overall state:** **Not yet evidenced**.

## The Options tab in the order of Word, 3 January 2027

Branch `feat/options-window`.

- **What it does:** File, Options is one tab with the pages of Word in its order, with Customise the ribbon and Quick Access Toolbar and more switches. The choices are kept on this computer. Import and Export use a file that somebody chooses. Nothing here makes a request.
- **Commands and results (Linux x86_64 container, Node.js 26.15.1, Electron from package-lock):**
  - `npm test`: 584 passed, 0 failed.
  - `BRIGHTDESK_OFFLINE_E2E=1 xvfb-run -a node --test tests/settings-pages.e2e.test.js`: 1 of 1 passed. In a real window with the network off, every page and every switch is clicked, in light and dark. No request was attempted.
- **Windows and macOS:** outstanding until the checks have run there.

## Ribbon and toolbar with ticks only, 2 January 2027

Branch `fix/ribbon-stays-still`.

- **What it does:** both lists of the page are about ticks. A tick shows a tab, or puts a button in the title bar. Nothing is added, removed or moved by hand, and nothing leaves its group. The ribbon also fits the window as soon as it is drawn, so the page under it does not move. Nothing here makes a request.
- **Commands and results (Linux x86_64 container, Node.js 26.15.1, Electron from package-lock):**
  - `npm test`: 569 passed, 0 failed.
  - `BRIGHTDESK_OFFLINE_E2E=1 xvfb-run -a node --test tests/settings-pages.e2e.test.js`: 1 of 1 passed, with the network off. No request was attempted.
- **Windows and macOS:** outstanding until the checks have run there.

## Ribbon and toolbar, 2 January 2027

Branch `feat/settings`.

- **What it does:** File, Options, Ribbon and toolbar lists everything on the ribbon behind arrows, with the pictures of the ribbon, and changes the small buttons in the title bar. The choices are kept on this computer. Nothing here makes a request.
- **Commands and results (Linux x86_64 container, Node.js 26.15.1, Electron from package-lock):**
  - `npm test`: 626 passed, 0 failed.
  - `BRIGHTDESK_OFFLINE_E2E=1 xvfb-run -a node --test tests/settings-pages.e2e.test.js`: 1 of 1 passed. In a real window with the network off, the list is compared with the ribbon itself, and a button is added to the title bar, moved, pressed, removed and still there after the window loads again. No request was attempted.
- **Windows and macOS:** outstanding until the checks have run there.

## Settings in one place, 2 January 2027

Branch `feat/settings`, made from `150c66ea10abaa66982be969ad6b016438a7ff3f`.

- **What it does:** File, Options shows every setting as groups of pages, with a search. Each switch is kept on this computer. Nothing here makes a request.
- **Commands and results (Linux x86_64 container, Node.js 26.15.1, Electron from package-lock):**
  - `npm test`: 644 tests: 615 passed, 0 failed, 29 skipped.
  - `BRIGHTDESK_OFFLINE_E2E=1 xvfb-run -a node --test tests/settings-pages.e2e.test.js`: 1 of 1 passed. In a real window with the network off, every page opens, every switch is turned over and back, and search finds a setting. No request was attempted.
- **Windows and macOS:** outstanding until the checks have run there.

## Rust native support inventory

A Rust Cargo workspace and N-API 8 `brightdesk-engine` already existed in this repository. The base engine exposed generic source chunking/analysis and embedding-related operations but the local Lists search UI did not use the Rust functions. This branch adds a real local record-search integration; it reuses the existing crate, N-API module, native loader, JavaScript fallback and packaging.

**Implemented on this branch:**
- Rust `searchTextMatches(query, candidates)` performs bounded ASCII case-insensitive text-field matching and returns matching field indices.
- Bounds: query up to 256 bytes, up to 10,000 text fields and 8 MiB combined text.
- The trusted main process checks the sender and validates the input; the context-isolated preload exposes one narrow method.
- `src/lists-service.js` exposes per-record searchable fields and supports filtering with precomputed matching record IDs while preserving status filtering and the original JavaScript search.
- The real Lists UI uses native search only for lists with at least 100 records, an ASCII query and at least 64 KiB of searchable text. Fields are passed separately so matches cannot cross column boundaries.
- Small lists, non-ASCII values, oversized data, unavailable native modules and native errors use the original JavaScript filtering path.
- Changes to list data invalidate the native-result cache.
- Added Rust unit tests, JavaScript fallback tests, service/UI integration tests and a parity-checked 3,000-record benchmark.
- Added PR-triggered Rust checks and Windows/macOS/Linux installer builds.

**Latest CI blocker:** The native validation job failed in run [50502627414](https://github.com/conz20/Brightdesk-Lists/actions/runs/50502627414) at commit `b768cff573ba13d55c4b23d1e34e6b24314bb21a`. GitHub returned no job steps or downloadable logs, so the failure cause is not yet established and no Rust compilation/test result can be claimed.

**Required verification still outstanding:**
- Run Rust formatting, Clippy, Cargo tests, native-required Node tests and the benchmark on this branch.
- Confirm the benchmark shows a meaningful benefit; keep the JavaScript path as the fallback regardless.
- Verify packaged native module loading and real list search in Windows, macOS and Linux installers.
- Run the offline launch, save/reopen, disconnect/reconnect and network/privacy acceptance checks.
- Record actual CI, benchmark, exact commit and platform evidence below. This implementation-status file is app-owned; it does not require or reference Brightdesk Suite.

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

## Packaged Rust evidence, 20 December 2026

GitHub does not start jobs for this private repository: its message names failed account payments or the spending limit.

Linux x64 was therefore checked by hand with Node.js 26.14.0, Rust 1.97.0 and Electron 45.8.0: the full suite with Rust required (318 passed, 0 failed), the same suite without Rust (318 passed, 0 failed), and Rust answering a search inside the packaged program.

**Outstanding:** Windows, macOS, and the pinned Rust 1.101.0.

Benchmark on Linux x64 (two cores): Local record search: Rust 10.58x faster. Same result.

## Installed product evidence, 20 December 2026

`node scripts/verify-installer.js <win|mac|linux> <installer folder>` installs the finished installer, makes work through the product's own window with the internet cut off, ends the program without warning, opens it again, loses and regains the connection, installs again over the top, checks the work is still there, and uninstalls. Node.js 26.14.0, Electron 45.8.0.

| System | Result |
| --- | --- |
| Windows Server 2025 x64, installer, commit `e4f203d`, [GitHub job 156225453631](https://github.com/conz20/Brightdesk-Lists/actions/jobs/156225453631) | Passed |
| macOS arm64, disk image and package, commit `e4f203d`, [GitHub job 156225453602](https://github.com/conz20/Brightdesk-Lists/actions/jobs/156225453602) | Passed |
| Linux x64, deb and AppImage, commit `e4f203d`, [GitHub job 156225453698](https://github.com/conz20/Brightdesk-Lists/actions/jobs/156225453698) | Passed |
| Later merges of `main`, on Linux x64 from the source | Full test suite, required Rust and offline use passed; the installers are built and tested again in the pull request |
| macOS on Intel processors | Outstanding: GitHub's free Macs are Apple silicon; the universal build is not yet run on an Intel Mac |

The internet is replaced by a local stand-in that records every request made by the windows and by the program behind them. Nothing was requested until new fonts were asked for, and then only `raw.githubusercontent.com` was contacted. Automatic updates stay switched off until a release exists.

A Rust module that was cut short ended the whole program on Linux. Its length is now checked before loading, and the JavaScript version takes over. Planner, Lists and Forms were opened with the module missing and made for another processor; Planner and Lists also with it cut short after the fix.

**Still outstanding:** upgrading from an older version (no earlier release exists, so the same version was installed again), Intel Macs, and importing and exporting files through the installed window while offline. With every network connection removed from the test computer, the full test suite passes, including a font download that drops halfway.

## Computer language detection, 27 December 2026

Branch `feat/computer-language-2026-12-27`, made from main at `e29fe6d3329e3b5fbed1da275998de1f08974c28`.

- **What it does:** the first start reads only the computer's own settings (Electron `app.getPreferredSystemLanguages()`, `app.getSystemLocale()`, `app.getLocale()` and `app.getLocaleCountryCode()`) and sets the menu, spelling, dictation and typing-font languages. No network request is made; the end-to-end check records every request the window makes that is not inside Brightdesk and expects none.
- **Offline:** the language packs, dictionaries, speech files and fonts it chooses from are all already on the computer. A font that would need a download is only named, never loaded.
- **Commands and results (Linux, Ubuntu 24.04.5 container, x86_64, Node.js 26.14.0, Electron from package-lock):**
  - `node --test tests/language-detection.test.js` — 17 of 17 passed. Without this change the file fails, because `src/language-detection.js` does not exist.
  - `npm test` — 470 tests: 446 passed, 0 failed, 24 skipped (the 4 end-to-end language checks, which need a display, and 20 that were skipped before).
  - `BRIGHTDESK_OFFLINE_E2E=1 xvfb-run -a npm run test:offline` — 5 of 5 passed, including the 4 language checks: German, Thai, Welsh and Arabic computers, with no requests outside the computer.
- **Windows and macOS:** outstanding until the Offline acceptance workflow on this pull request has run there. A test on Linux is not evidence for them.
- **Not yet done:** menus for the 59 catalogue languages that have no translation yet (marked "none yet" in the catalogue); the 33 translated menu packs are machine-made and marked as not yet checked by a native speaker; spelling for a language without a Brightdesk dictionary on Windows and Linux; dictation in languages without an offline speech model.

## Typing before the fonts are listed, 1 January 2027

Branch `fix/typing-before-fonts-2027-01-01`.

- **What went wrong:** the start-up waited for the list of fonts before it drew the work, so on a computer that is slow to list them there was nothing to type in.
- **What changed:** the language is set first, then the work is drawn, then the fonts are read. The work is not drawn again when they arrive, so typing is not interrupted.
- **Test:** `tests/slow-start.e2e.test.js` holds the list of fonts back and types meanwhile. It fails without the change and passes with it (Linux x86_64 container, Node.js 26.15.1).
- **Windows and macOS:** outstanding until the offline checks have run there with this change.

## Update checks send no identifier, 1 January 2027

- **What was wrong:** the update library adds a lasting random number for each computer to every update check, and Brightdesk Lists did not stop it. That breaks section 4 of the contract.
- **What changed:** every computer now sends the same word. `tests/update-privacy.test.js` runs the real library and reads the headers it would send.
- **Also:** the steps for getting past a macOS security warning are gone from the install window, the installer's last screen and the README (owner's decision, 1 January 2027).
- **Checked on Linux x86_64, Node.js 26.15.1.** An installed copy, Windows and macOS: outstanding.
