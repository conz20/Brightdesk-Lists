# Brightdesk Lists

> **Portfolio contract:** This repository follows the [Brightdesk Portfolio Charter](https://github.com/conz20/Brightdesk-suite/blob/main/docs/architecture/BRIGHTDESK_PORTFOLIO_CHARTER.md) alongside its repository-specific requirements.


<p align="center"><img src="assets/branding/mark.svg" width="82" height="82" alt="Brightdesk brand mark"><br><strong>Brightdesk</strong></p>
<p align="center"><img src="assets/branding/icons/lists.svg" width="112" height="112" alt="Brightdesk Lists product icon"></p>
<p align="center"><sub>This original Brightdesk product icon is used by the standalone desktop application and its Windows, macOS and Linux installers. The application can be opened directly or launched from Brightdesk Office Suite.</sub></p>

> The Suite launcher remains unchanged. It is an optional way to open or focus the separately installed Brightdesk Lists application; it does not host the Lists interface.

<p align="center"><strong>Create structured lists to track projects, inventories and records.</strong></p>

<p align="center"><a href="https://raw.githubusercontent.com/conz20/Brightdesk-Lists/main/assets/previews/lists.svg"><img src="assets/previews/lists.svg" width="100%" alt="Brightdesk Lists window with sample content"></a></p>

<p align="center"><sub>Select the picture to open it full size.</sub></p>

> **Drawn from the real product.** This is a vector drawing of the Brightdesk Lists window as it was on 21 December 2026, running from source on Linux with made-up sample content. It is not a verified screenshot of an installed copy.

## Development toolchain

The project development and validation runtime is **Node.js 26.15.1 LTS**. The Rust native-engine toolchain is **Rust 1.101.0**. The checked-in runtime files, package lock metadata, development container and GitHub Actions quality workflow use these same versions. Routine quality checks run on GitHub-hosted Linux and do not depend on the owner's Mac.

## Desktop implementation

This repository contains the desktop source for Brightdesk Lists. Electron hosts the desktop interface, the product module is maintained in `src/lists-service.js`, and the professional visual system is loaded from `src/design-system.css`. The image above is a vector drawing of the real window.

- **Installed-program check matches the terms change**: the Windows and macOS installer check no longer waits for an in-product Terms screen, because those installers already ask for agreement; Linux still does. `tests/installed-check-terms.test.js` keeps the check in step with `src/installer-terms-policy.js`.
- The ribbon always fits the window: when it is narrow, small buttons keep only their icons (their names stay as tips), then whole groups fold into one button that opens them. It does this as soon as the ribbon is drawn, so the page under it stays still and a click lands where it was aimed.
- [Desktop interface](src/index.html)
- [Brightdesk Lists feature module](src/lists-service.js)
- [Brightdesk visual system](src/design-system.css)
- [Interface integration tests](tests/lists-ui-integration.test.js)
- [Shared Brightdesk Suite](https://github.com/conz20/Brightdesk-suite)

## Shared Brightdesk design standard

The product follows the [Brightdesk visual and interaction standard](https://github.com/conz20/Brightdesk-suite/blob/main/docs/BRIGHTDESK_VISUAL_STANDARD.md) for branding, icon usage, layout, responsive behaviour and accessibility.



### Live interaction motion

The shared motion stylesheet now animates the entry of the document and product workspaces, the Get apps and Languages views, and native disclosure-panel content. Product buttons use the shared timing and easing scale while preserving the existing horizontal navigation hover treatment. Update checks and downloads show a decorative loading spinner beside the live status text; presentation mode uses the shared open/close overlay and closes immediately when reduced motion is requested.

## Shared motion foundation

This product bundles the canonical Brightdesk motion stylesheet locally at `src/motion.css`, loaded after `src/design-system.css`. Existing product controls use the shared fast timing and standard easing tokens (120 ms); the shared scale also defines 180 ms and 260 ms transitions. Reusable surface, interactive-control, overlay, progress and loading-indicator primitives are available for product-owned components.

The stylesheet is packaged with the desktop product and does not load from GitHub or another network service at runtime. The `prefers-reduced-motion: reduce` setting disables the shared transitions and spinner animation. Motion does not replace keyboard focus, accessibility semantics or component-specific state handling.

## Languages

The Lists window, with its toolbar, menus, panes, pop-up windows and File area, can be shown in 60 languages. The nine kinds of English differ only in spelling. Arabic, Hebrew, Persian and Urdu are shown right to left.

| No. | Language | No. | Language | No. | Language |
| ---: | --- | ---: | --- | ---: | --- |
| 1 | English (Australia) | 21 | French (France): Français (France) | 41 | Persian: فارسی |
| 2 | English (United States) | 22 | German (Germany): Deutsch (Deutschland) | 42 | Polish: Polski |
| 3 | English (United Kingdom) | 23 | Greek: Ελληνικά | 43 | Portuguese (Brazil): Português (Brasil) |
| 4 | English (Canada) | 24 | Gujarati: ગુજરાતી | 44 | Punjabi: ਪੰਜਾਬੀ |
| 5 | English (New Zealand) | 25 | Hausa | 45 | Romanian: Română |
| 6 | English (Ireland) | 26 | Hebrew: עברית | 46 | Russian: Русский |
| 7 | English (South Africa) | 27 | Hindi: हिन्दी | 47 | Sinhala: සිංහල |
| 8 | English (India) | 28 | Hungarian: Magyar | 48 | Slovak: Slovenčina |
| 9 | English (Singapore) | 29 | Igbo: Asụsụ Igbo | 49 | Spanish (Spain): Español (España) |
| 10 | Amharic: አማርኛ | 30 | Indonesian: Bahasa Indonesia | 50 | Swahili: Kiswahili |
| 11 | Arabic: العربية | 31 | Italian: Italiano | 51 | Swedish: Svenska |
| 12 | Bengali: বাংলা | 32 | Japanese: 日本語 | 52 | Tamil: தமிழ் |
| 13 | Burmese: မြန်မာ | 33 | Kannada: ಕನ್ನಡ | 53 | Telugu: తెలుగు |
| 14 | Chinese (Simplified): 简体中文 | 34 | Khmer: ខ្មែរ | 54 | Thai: ไทย |
| 15 | Chinese (Traditional): 繁體中文 | 35 | Korean: 한국어 | 55 | Turkish: Türkçe |
| 16 | Czech: Čeština | 36 | Malay: Bahasa Melayu | 56 | Ukrainian: Українська |
| 17 | Danish: Dansk | 37 | Malayalam: മലയാളം | 57 | Urdu: اردو |
| 18 | Dutch: Nederlands | 38 | Marathi: मराठी | 58 | Vietnamese: Tiếng Việt |
| 19 | Filipino | 39 | Nepali: नेपाली | 59 | Yoruba: Yorùbá |
| 20 | Finnish: Suomi | 40 | Norwegian: Norsk bokmål | 60 | Zulu: isiZulu |

- **Follows this computer the first time it opens.** Lists reads the computer's own language and region (never the internet, an address or any online service) and sets four things: the menu language, the spelling language, the dictation language and a typing font for that language's writing system. Each can be changed under Help, Languages, and a choice the person makes is kept: detection never changes it again. **Use this computer's language** on the same page follows the computer once more. Somebody who already used Lists before keeps their settings.
- When the computer's language has no menus yet, the menus are in English and the language page says so. Spelling, dictation and the font are still set where this copy has them. Dictate in this product has offline speech files for 19 languages (English, Bahasa Indonesia, Bahasa Melayu, Deutsch, Español, Français, Italiano, Nederlands, Polski, Português, Svenska, Tiếng Việt, Türkçe, Русский, Українська, ไทย, 中文, 日本語, 한국어). For any other language, dictation types English and the language page says dictation in that language is not available offline yet.
- The typing font is chosen only from fonts already on this computer, such as Noto Sans Thai, Noto Sans Arabic or Noto Sans JP. A free font that needs a download is only suggested by name; it is downloaded from the Brightdesk-Fonts catalogue only if the person chooses it.
- `src/language-catalogue.json` lists 108 languages: the ones offered by [Microsoft 365 Apps](https://learn.microsoft.com/en-us/microsoft-365-apps/deploy/overview-deploying-languages-microsoft-365-apps) (all 95) and by [Google](https://support.google.com/accounts/answer/32047?hl=en) ([Docs](https://support.google.com/docs/answer/187189?hl=en)), plus Amharic, Burmese, Khmer and seven more kinds of English, which Brightdesk added, with the writing systems a font needs for each. Menus are shown in 65 of them so far (56 translated, such as Portuguese (Portugal) using the Brazilian wording, and 9 kinds of English); the other 43 show English menus until their translations are added. The catalogue marks each translated menu as machine-made and not yet checked by a native speaker. `src/language-detection.js` makes the choices and is tested in `tests/language-detection.test.js` and, in the real window, `tests/language-detection.e2e.test.js`.
- List names, columns, choices, views and items stay as you typed them, even a column called "Filter" or an item that says "Done".
- Command search finds a command by its name in the chosen language and by its English name. Keyboard shortcuts are the same in every language.
- When a file cannot be opened, a plain reason is shown in the chosen language, such as that the file is damaged or incomplete.
- **Not yet read by native speakers.** The translations were written by an AI assistant. Corrections are welcome.
- Messages are translated too: the notes at the bottom of the window, update messages and the questions and notes Lists shows in a small window, such as "Delete this comment?". A name inside a message, such as a list, a view, a column or an error from the computer, stays as it was written.
- Hover tips are translated too, including the longer button tips and the tips inside pop-up windows. A keyboard shortcut in a tip stays as it is, such as (Ctrl+Shift+F).
- The start page is translated too: every template's name, group, description and list of what is inside. The words inside lists made from a template stay as they are.
- **Template search in every language:** a template is found by the words shown in the chosen language, and by its English name.
- **Clearer wording:** the label Colour now names a colour to choose in the eight languages where it meant “in colour”, and the start page calls New by its own name in Greek, Tamil and Urdu.
- The Print page, the other File pages and the Fonts window are translated too. Names of fonts and of their styles stay as they are.
- The font list, the size list and the Fonts window now open in every language. Before, they appeared only in English.
- **Menus in every language:** the Share menu's save items and the short line under each template are translated too.
- **Still in English:** the columns and example items of the ready-made lists, and a few messages of the older shared screens.
- In Arabic the window runs from right to left.
- The Home page, with its templates and the start-up setting in Options, is translated too.

The words are in `src/window-words/`, one file for each language, and `src/window-words.js` shows them. The tests fail when a word, or a blank such as `{count}`, is missing.

Brightdesk Lists is connected to [Brightdesk-Localization](https://github.com/conz20/Brightdesk-Localization), which holds the wording of every Brightdesk product. New words added here reach it each day by themselves. Corrections from translators come back with `npm run words:update`, which changes only `src/window-words/`; run `npm test` afterwards and open a pull request. This is a developer step: the installed product already contains its words and needs no internet for them.

## Fonts and text sizes

The Font and Font size boxes are drop-down lists you can scroll through or type in. Choose a font and size for each list. They are saved with the list and do not change its records.

- The list holds about 2,070 free fonts: Google Fonts, Microsoft's open fonts, and fonts from SIL Global, Noto and other publishers. Fonts already on the computer appear too, including Aptos and other Microsoft fonts. Brightdesk never copies or supplies Microsoft's proprietary fonts. When a file asks for Calibri, Cambria, Arial, Times New Roman, Courier New, Georgia or Aptos and the computer does not have it, a built-in free font is drawn instead and the file keeps the name.
- Type the name of a language, in English or as its speakers write it, to see the fonts that suit it. More than 120 languages are listed.
- 160 font families are built in and work offline straight away, with at least one for every language in the list. They include free fonts with the same letter widths as Calibri, Cambria, Arial, Times New Roman, Courier New and Georgia.
- A cloud with a down arrow marks a font that is online. Choose its name to use it straight away while connected; it takes a moment to load each time. Click the cloud to download it: the cloud goes, and the font then also works offline in every Brightdesk product.
- **More fonts…** opens a larger view to preview, compare and install fonts.
- Windows that ask for a name or an answer have their normal size and spacing again. The font window no longer changes them.

The shared code in `src/vendor/brightdesk-fonts` and `src/vendor/brightdesk-type-preview` is copied from those repositories. `src/vendor/fonts-vendored.json` records the exact versions. Change it there, not here.

## Cross-platform consistency

The Windows, macOS and Linux editions use the same approved Brightdesk interface and supported product scope. Shared layout, typography, spacing, component states and navigation follow the [Brightdesk visual and interaction standard](https://github.com/conz20/Brightdesk-suite/blob/main/docs/BRIGHTDESK_VISUAL_STANDARD.md). This product's original icon and approved accent remain the same on every operating system. Only operating-system integrations such as window controls, native file dialogs, keyboard conventions and package formats may adapt to platform conventions. The font tests run on Windows, macOS and Linux for every change to the source or tests (`.github/workflows/font-checks.yml`), and each pull request shows their results. When a document names a Windows or Office font the computer does not have, such as Verdana, Segoe UI, Consolas or Meiryo, a built-in free look-alike is drawn in its place and the document keeps the name. Segoe UI is drawn with Microsoft's own open-licence Selawik, which is built in. Inconsolata, Chakra Petch, Ubuntu Sans, Ubuntu Sans Mono and the Tibetan fonts Jomolhari and Uchen from Google Fonts can now be downloaded as well. Seven more Google Fonts families can be downloaded too: Cal Sans Text UI, Google Sans Gurage, Google Sans Khmer Loopless, Google Sans Lao Loopless, Google Sans Thai Loopless, Metropolitan Line and Sistype. When no font matches what you type in the font box, it says so straight under the box. The full font browser says so too. Typing a size that is not in the size list now says so too.

| Operating system | Configured package targets |
| --- | --- |
| Windows | x64 NSIS installer (.exe) |
| macOS | Universal disk image (.dmg), package installer (.pkg) and archive (.zip) |
| Linux | x64 AppImage (.AppImage) and Debian package (.deb) |

These are configured build targets, not confirmation that a package has passed its native build, installation, upgrade and removal checks. Each operating system must pass its own release verification before its download is described as available.

**Terms and first launch:** You agree to the Brightdesk Terms and Conditions once. On Windows and macOS the installer shows them, so the product opens straight away afterwards. On Linux `installer/install-linux.sh` shows them, so the product opens straight away afterwards too. A Linux package installed without that script shows them the first time the product opens. Accept continues; declining or closing the window exits the product.

**Updates and removal:** The approved product version and feature scope must remain aligned across all operating systems. Update packages must come from the same tested release. Native installation and removal controls can differ by operating system, but the expected outcome is consistent: remove the product without silently deleting local project data. Do not claim update, upgrade or uninstall verification for an operating system until its native workflow has passed.

## The Lists window

- Work in the Lists window: one command row, your lists at the side, coloured choices, and a side pane for adding and changing items. Switch between All items and a Board you can drag cards across.
- A new item starts with the first choice in each Choice column, so it can be saved straight away. Lists can be saved as a CSV file.
- **Settings in one place**: **File, Options** shows every setting as groups of pages with a picture, and **Search settings** finds any of them by its name in your language or in English. Cmd+comma on a Mac and Ctrl+comma on Windows and Linux open it too.
- **Ribbon and toolbar**: under File, Options, **Ribbon** shows everything on the ribbon. An arrow opens each group, and every button has the same picture as on the ribbon. **Quick Access Toolbar** is the same list: a tick puts a button in the title bar, up to 12 of them, and without the tick it is gone. Nothing moves out of its group. The three dots in the title bar go straight there. The choices are kept on this computer.
- Turn AutoSave on or off at the top left. When it is off, changes wait for Save, the title bar shows "Not saved", and closing asks whether to save.
- Undo and Redo take back any change, one step at a time.
- Dictate in 19 languages into any text box, and choose the language in the dictation bar. Speech becomes text on this computer, with no internet, and no sound is kept. Accuracy differs between languages. If unclear sound makes the speech files repeat themselves, the repeat is typed once.
- Use File for New, Info, Save, Print, Share, Export and Options.
- Print from File or with Ctrl+P. Choose the printer, copies, pages, one or both sides, collating, direction, paper size, margins, pages per sheet and colour, with a preview of the real paper. Choose Save as PDF instead of a printer to keep a file.
- **Help with printing**, next to the Print button, explains the Print page and what to do when a printer is paused, offline or not taking jobs. It works offline and in every language of the window. A PDF that is saved from the Print page replaces an older one only when it is complete.
- The Print page starts with the default printer of the computer and says when a printer is paused or offline. It leaves out colour or two-sided printing when the printer has said it cannot do them, takes margins of your own in centimetres, and opens the printer settings of the computer to add a printer. What comes out of the printer is the same paper as the preview.
- Print what is on show, the ticked items, everything, or the details of each item. Wide lists start sideways. The preview can also fit its width. A printer that refuses jobs is named, nothing is said to be sent to it, and a job for a paused or offline printer is said to wait. The state under the printer's name follows the printer after each job, and a printer that is gone says "Not found".
- **More kinds of column**: Number, Currency (15 currencies), Yes or No, and Person, next to Text, Date and Choice. Rename, hide or delete a column from its heading.
- **Bring in a CSV or Excel file** (Import, or Ctrl+Shift+O): each line becomes an item, and Lists works out which columns are numbers, money, dates, choices, people or ticks. Change any of them before the list is made. Files up to 50 MB can be read; a list that does not fit on the computer is refused and nothing is changed.
- **Ready-made lists**: New list offers 12 to start from, such as Stock and supplies, Work progress, Costs and bills, Contacts and Trips. Each has its own columns, views, colours and reminders. Start empty or with a few examples. You can also copy the columns of one of your own lists.
- **Templates with real pictures**: 16 ready-made lists (among them work, problems, stock, equipment, contacts, an event, a new starter, hiring, content, trips, costs and risks) on the Home and New pages, with a few example items if you want them. Examples never set off a reminder. Search or choose a group, look at a large picture, then press Create. The pictures are taken from Brightdesk Lists itself, in light and dark, so they show what opens. They come with the product and work offline. Some carry words or figures from ArtCraft's open-source WordCraft, under the MIT licence; `THIRD_PARTY_NOTICES.md` has the credit.
- **Opens on Home, like Word**: the window starts on the Home page, with a blank file, the template pictures and recent work. Back or Esc goes straight to your work, and File > Options > Start up turns this off. The Save button on the Save as page looks the same before and after Print was opened. `tests/start-on-home.test.js` and `tests/save-button-look.test.js` cover it.
- **The empty file on top, with a real picture**: like Word, the empty file sits on its own "Start new" row above the templates on Home and New, as a large card with a picture of what opens, taken from the product itself in light and dark. `npm run templates:pictures blank` takes it again. A list from a CSV or Excel file has its own picture beside it.
- **Light pictures, templates that follow your mode**: the template pictures you click on are always the light version, in light and dark mode alike. Once opened, a template follows your mode, so in dark mode it shows dark.
- **Your own templates**: import a template downloaded from Microsoft, Google, Canva or any other site (.xlsx, .xltx, .xlsm or .xltm). It is checked first: the file must really be what its name says, nothing inside may try to escape the file or swell to a huge size, and files holding programs are refused. Macros, ActiveX controls and objects from other programs are removed, and links that would fetch something are dropped. The computer's own virus scanner checks it too where one can be used (Microsoft Defender on Windows, ClamAV on Linux; macOS has none a program can call). A file that fails is moved to a quarantine folder and never opened. Imported templates appear under **Your templates** on the New page with a preview, open as new work and can be removed. They are kept in this product's user-data folder (`Templates/Imported`), apart from the built-in templates, so updates and reinstalling leave them in place, and they work offline. **Find templates online** opens template websites in your web browser; Brightdesk downloads nothing itself. Every installer build checks that an imported template is still there after installing again, after uninstalling and after installing fresh, on Windows, macOS and Linux. The reasons for refusing or changing a template are shown in every language Brightdesk speaks.
- **Calculated columns**: work out a value from other columns, such as `[Price]*[Count]` or `IF([In stock]<5,"Order more","Enough")`, with more than 30 functions. The answer for your first item shows while you type, and a sum that cannot be done says why.
- **Long text, Place and Picture columns**: pictures show in the list and on the cards of the Gallery, and stay on this computer.
- **Reminders** (Ctrl+Shift+R): get a message on this computer some days before a date in the list. They come while Brightdesk Lists is open, and a missed one comes the next time you open it.
- **Change many items at once**: tick items in the table, or all of them at the top, then change a value, move them to a folder or delete them together (Ctrl+Shift+M and Ctrl+Delete). When one item cannot take a value, none is changed and you read which one it was.
- **Right-click an item**: choose Open, Change…, Move to folder… or Delete. Right-clicking an item that is not ticked ticks only that item; right-clicking one of several ticked items acts on all of them, and then Open is left out. Delete moves items to the recycle bin, as the Delete button does.
- **Folders** (Ctrl+Shift+F): put items in folders, and folders in folders, by dragging or with Move to folder. A search or a filter looks in all of them. Deleting a folder keeps what is in it.
- **From another list**: a column can point at an item of another list, such as a supplier. When that item gets another name, the column follows.
- **Ask only when needed**: a column can wait until another one has a certain value, such as Buyer only when Sold is Yes.
- **Checks**: say what has to be true, such as `[Price]>=[Cost]`, and write the message people read when it is not.
- **Totals**: show a sum, average, smallest, largest or count under a column. It counts the items on show, and it is printed too.
- **Earlier versions**: every item keeps its last 25 changes, and you can go back to before any of them.
- **Recycle bin** (Ctrl+Shift+B): deleted items and lists wait there for 30 days, with their pictures and files, and come back with one click.
- **Filters and saved views**: show only the items that fit, choose which columns to see, sort and group, then save it all under a name. Saved views stand next to All items, Board, Calendar and Gallery.
- **Colour rules**: give a box or a whole item a colour when it fits a rule, such as a date that has passed or an amount that is low.
- **Attachments and comments** on every item. Files stay on this device, up to 25 MB each, and search also looks in comments and file names.
- Sorting changes only how a list is shown. The order in which items were added is kept.
- **Keyboard shortcuts** to add items, move through the grid and copy from the item above, with the whole list under F1.
- **More keyboard shortcuts**: email the list, F12 for Save as or export, Ctrl+W to close, and Alt+` to start dictation.
- Email your work as text, or save a PDF to attach. Lists opens your own email program; you choose who it goes to and press Send.
- **Updates wait for you.** Lists never downloads or installs an update by itself. Choose **Download update**, then **Restart to install** when you are ready. Without internet only the update check stops; your lists keep working.
- Choose Light, Dark or Match my computer. The same design is used on Windows, macOS and Linux.
- See items in a Calendar by their first date column, or in a Gallery of cards. Drag an item to another day to change its date, or double-click a day to add an item.
- The days at the top of the Calendar are shown in the language you chose.
- The Calendar shows its month in the chosen language, and the column menu, saved views, comments and empty lists are translated too.
- Choose a column heading to sort by it or to group items by it.
- Choose Edit in grid view to change many items in place, then Exit grid view when you have finished.

The print preview uses PDF.js 6.5.438 from Mozilla (Apache License 2.0), kept in `src/frame/pdfjs/` with its licence. The Print page is the shared one of [Brightdesk-Printing](https://github.com/conz20/Brightdesk-Printing/blob/main/docs/print-page.md), copied into `src/vendor/brightdesk-printing/` and never edited here. On 22 December 2026 real jobs were printed through a Linux print queue and the finished pages were compared with the preview. It has not been tried on Windows or macOS or on a physical printer yet.

`src/frame/` holds the window shared by the Brightdesk products, and `src/lists-window.js` holds the parts that belong to Lists. Dictation uses `sherpa-onnx` 2.0.4 and the Moonshine Tiny English model, a Thai Zipformer model for Thai, and the multilingual Whisper base model for 17 other languages, which `scripts/prepare-speech-model.js` fetches and checks when Lists is packaged; Lists itself never downloads them. On the three real Thai recordings supplied with the Thai model, it got 14% of characters wrong and Whisper base got 78% wrong. That is a small test, and those recordings may favour the Thai model. Dictation has been checked on Linux only, with a recording played through a pretend microphone. Real microphones, Windows, macOS and Australian accents are still to be tested.

If Lists' own speech files cannot start, Brightdesk Voice takes over for English. It runs the Moonshine model in its own native host, which the installer carries in `native-host/dictation`, and hears the microphone itself, on this computer. `src/frame/speech-backup.js` decides when Voice may help: only for English, and not when the microphone is missing or not allowed. Copies without that folder, such as Intel Macs, keep Lists' own dictation only. Voice dictation was checked in Brightdesk Voice's own CI on Linux, Windows x64 and Apple Silicon macOS with synthetic speech; it has not been tried inside an installed Lists yet.

## Keyboard shortcuts

Press F1 (Fn+F1 on a Mac) to see this list while you work.

| What it does | Mac | Windows | Linux |
| --- | --- | --- | --- |
| **Items** |  |  |  |
| Add new item | Cmd+N | Ctrl+N | Ctrl+N |
| Edit in grid view or stop | Cmd+E | Ctrl+E | Ctrl+E |
| Search this list | Cmd+F | Ctrl+F | Ctrl+F |
| Change the chosen items | Cmd+Shift+M | Ctrl+Shift+M | Ctrl+Shift+M |
| Delete the chosen items | Cmd+Fn+Delete | Ctrl+Delete | Ctrl+Delete |
| New folder | Cmd+Shift+F | Ctrl+Shift+F | Ctrl+Shift+F |
| Recycle bin | Cmd+Shift+B | Ctrl+Shift+B | Ctrl+Shift+B |
| **Grid view** |  |  |  |
| Next item | Down | Down | Down |
| Previous item | Up | Up | Up |
| Keep this and go down | Return | Enter | Enter |
| Copy from the item above | Cmd+D | Ctrl+D | Ctrl+D |
| First item | Cmd+Fn+Left | Ctrl+Home | Ctrl+Home |
| Last item | Cmd+Fn+Right | Ctrl+End | Ctrl+End |
| **Lists** |  |  |  |
| New list | Cmd+Shift+N | Ctrl+Shift+N | Ctrl+Shift+N |
| New list from a CSV or Excel file | Cmd+Shift+O | Ctrl+Shift+O | Ctrl+Shift+O |
| Add column | Cmd+Shift+C | Ctrl+Shift+C | Ctrl+Shift+C |
| Rename this list | Fn+F2 | F2 | F2 |
| Filter and columns | Cmd+Shift+L | Ctrl+Shift+L | Ctrl+Shift+L |
| Colour rules | Cmd+Shift+K | Ctrl+Shift+K | Ctrl+Shift+K |
| Reminders | Cmd+Shift+R | Ctrl+Shift+R | Ctrl+Shift+R |
| Export | Cmd+Shift+X | Ctrl+Shift+X | Ctrl+Shift+X |
| Email as text | Cmd+Shift+E | Ctrl+Shift+E | Ctrl+Shift+E |
| **Everywhere** |  |  |  |
| Save | Cmd+S | Ctrl+S | Ctrl+S |
| Open a file | Cmd+O | Ctrl+O | Ctrl+O |
| Print | Cmd+P | Ctrl+P | Ctrl+P |
| Options | Cmd+, | Ctrl+, | Ctrl+, |
| Undo | Cmd+Z | Ctrl+Z | Ctrl+Z |
| Redo | Cmd+Y | Ctrl+Y | Ctrl+Y |
| Cut | Cmd+X | Ctrl+X | Ctrl+X |
| Copy | Cmd+C | Ctrl+C | Ctrl+C |
| Paste | Cmd+V | Ctrl+V | Ctrl+V |
| Search for a command | Option+Q | Alt+Q | Alt+Q |
| Show or hide the ribbon | Cmd+Fn+F1 | Ctrl+F1 | Ctrl+F1 |
| Move to the next part of the window | Fn+F6 | F6 | F6 |
| Move to the previous part of the window | Shift+Fn+F6 | Shift+F6 | Shift+F6 |
| Save as, or export | Fn+F12 | F12 | F12 |
| Close the window | Cmd+W | Ctrl+W | Ctrl+W |
| Start or stop dictation | Option+\` | Alt+\` | Alt+\` |
| Show this list | Fn+F1 | F1 | F1 |
| Open File | No shortcut | Alt+F | Alt+F |

Some Linux desktops also keep a few Alt and Ctrl+Alt keys for themselves. You can change those in the settings of the desktop.

## Current first-use workflows

- Create, rename and delete separate lists.
- Add, edit and delete records with a title, status, priority, due date and notes.
- Add custom text, date, choice, number, currency, yes or no and person columns.
- Search across records, filter by status and sort by a selected column.
- Keep list data locally on the current device.

**Not included in this first version:** Shared editing, user permissions, automation, connected data sources and online forms.

### Window start-up repair (16 December 2026)

The shared page scripts no longer clash in the global scope, so the Forms, Planner, Database and Workspace modules load, and language settings are no longer nested inside a hidden workspace. `tests/page-startup.test.js` covers both cases.

## Implementation status

**Desktop source is committed to `main`.** This repository includes an Electron desktop shell, product modules, the shared visual system, Rust engine integration, build scripts and automated interface tests. The interface design image is not a screenshot from a running build. A platform desktop installer should only be described as ready after its build and verification checks pass.

## Design brief

See [docs/DESIGN_BRIEF.md](docs/DESIGN_BRIEF.md) for the screen designs, navigation and acceptance targets.

## Related project

[Brightdesk Office Suite](https://github.com/conz20/Brightdesk-suite)

## Desktop installer workflow

The `product-installers.yml` quality job is the single automatic quality gate for pull requests and pushes to `main`. It runs the Node.js and Rust checks once on GitHub-hosted Ubuntu. The separate `quality.yml` workflow is now owner-triggered from `main` only, so the same full quality suite is not run twice on every push. The installer workflow starts only when the repository owner dispatches it from `main` with `build_installers=true`. The default is `false` and skips every installer job. It runs its required quality checks on GitHub-hosted Ubuntu before any explicitly requested Windows, macOS and Linux build.

The macOS installer is universal: it runs on Apple-chip and Intel Macs. After the installer matrix, a GitHub-hosted Intel Mac (`macos-15-intel`) takes the same macOS installer, checks that its Rust native engine loads there, and installs it, uses it without internet, installs it again and uninstalls it. Each installer also gets a SHA-256 checksum: it is written and checked on the machine that built it, checked again on the Intel Mac, and checked once more before an approved release, which then attaches only the installers and one `SHA256SUMS.txt` file.

A change merged into `main` never cancels an installer build started by hand: each kind of start (push, pull request, manual) waits in its own lane, and `tests/installer-build-lane.test.js` checks this.

Installer files are retained as GitHub Actions artifacts for review. They are not automatically published as customer downloads. Publishing is a separate owner-only action, restricted to an explicit approval from the `main` branch after all platform builds and verification checks pass.

See [the desktop installer guide](docs/DESKTOP-INSTALLERS.md) for product-specific build and verification commands. Build configuration does not prove that installers have already been built, installed, upgraded or removed successfully. The workflow does not request a self-hosted runner or personal computer.

The test job of `desktop-installers.yml` installs the locked dependencies with `npm ci` before its Rust checks and tests. Before 28 December 2026 it skipped that step, so its tests stopped at missing packages and no installer was built. `tests/workflow-dependency-install.test.js` now checks that every workflow job installs the dependencies before it runs the tests.


### Brightdesk Lists on a Mac

The Mac installers are offered to customers once Apple has approved them and one has opened with no warning on a real Mac. Nobody is asked to change a security setting. macOS asks once for the microphone the first time you dictate. The last screen of the Mac installer appears in the language your Mac uses; any language Brightdesk Lists does not offer shows English.

A check for updates sends nothing about you, your work or your computer: `tests/update-privacy.test.js` checks this.

## Documentation freshness

The root README is maintained alongside the product, not as an end-of-project task. Every pull request that changes application code, tests, UI, design assets, screenshots, icons, configuration, dependencies, packaging, or build/release workflows must also update this README in the same pull request. Keep feature status, screenshots and visual references, application icons, setup/build instructions, platform compatibility, and repository links aligned with the latest verified implementation. Describe planned or untested functionality as planned, never as completed. The **README freshness** GitHub Actions check requires a root `README.md` update whenever a pull request or direct push to `main` changes a non-Markdown file; a passing check confirms inclusion, while reviewers remain responsible for checking factual accuracy and current visuals. Dependabot pull requests that only change dependency and workflow files (`package.json`, `package-lock.json`, `Cargo.toml`, `Cargo.lock` and `.github/workflows`) are let through, because Dependabot cannot edit this README; anything else added to them still needs a README update.

## Licence and project identity

Brightdesk Lists source code is licensed under the standard MIT License in [LICENSE](LICENSE). MIT permits use, modification and redistribution of covered code, including commercial use and sale, provided the required notices are retained. Official Brightdesk downloads remain free of charge; that distribution policy does not narrow the MIT rights already granted.

MIT does not grant a general right to present a modified build as an official Brightdesk release or to use Brightdesk branding misleadingly. Third-party dependencies, fonts and other bundled resources retain their own terms; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). The portfolio-wide [licensing and brand standard](https://github.com/conz20/Brightdesk-suite/blob/main/docs/LICENSING_AND_BRAND_STANDARD.md) and [official release identity policy](https://github.com/conz20/Brightdesk-suite/blob/main/BRAND-AND-RELEASE-IDENTITY.md) explain those boundaries.

## Current desktop runtime

The desktop application uses Electron **45.8.3** (stable) and electron-builder **26.18.1**. Development and CI use Node.js **26.15.1 LTS**; repositories with the shared native engine also use Rust **1.101.0**. Electron bundles Node.js **24.24.0** internally, separate from the development runtime. Customers do not need Node.js or Rust installed to use the desktop application. Word import previews use Mammoth **1.13.1**. Word export uses the docx library **9.18.0**.

## Dependency security

ExcelJS workbook support is pinned to the patched `unzipper` **0.12.5** release. The lockfile and regression tests check the resolved dependency and its required packages; CI also runs the dependency security audit.

## Imported Microsoft source code

The Microsoft Fluent UI Web Components and selected Power Fx source snapshots are committed on this repository's `main` branch under `src/vendor/microsoft/` for engineering review. They are not loaded by the Brightdesk Lists runtime. Fluent UI needs its complete local FAST dependency set, Brightdesk theming, accessibility review and tests before use. Power Fx is C#/.NET source and is not integrated. See [the Microsoft source import map](docs/MICROSOFT_SOURCE_IMPORT_MAP.md) and [the calculated-column integration plan](docs/POWER_FX_CALCULATED_COLUMNS_INTEGRATION_PLAN.md). The existing list schema remains unchanged.

Brightdesk is an independent product; these source imports do not imply Microsoft affiliation.

## Installer build script

`scripts/build-app.js` starts electron-builder's own CLI with the running Node.js binary rather than `npx` through a shell, so installer builds on Windows also work from folders whose paths contain spaces or shell characters. `tests/build-app-invocation.test.js` covers this.

The installer builder uses `tar` 8.2.3, which fixes the high-severity `tar` notices of December 2026, including those published late in the month. `tar` is a build tool only and is not part of the installed app.

Saving and exporting never write into the old file. `src/safe-save.js` writes a complete new file beside it, flushes it to the disk and only then gives it the old file's name, so a save that stops half-way leaves the last saved file whole.

### Spelling dictionaries and the network

On Windows and Linux, Electron's built-in spell checker used to download dictionaries from a Google server when the program opened. `src/spellcheck-network.js` stops that. English word lists (Australia, Canada, United Kingdom and United States) come with Brightdesk Lists in `src/spelling/` instead, and `src/bundled-spelling.js` puts them where the checker looks. Spelling follows the English of the computer. Windows uses its own list where it has one. macOS uses its own spell checker.

Wrong words are underlined in red while somebody types. A right click in a text box offers up to five corrections, with Cut, Copy and Paste (`src/spelling-menu.js`). There is no "add to dictionary" yet. There are also lists for French, German, Spanish, Italian, Russian, Turkish, Dutch, Swedish, Greek, Persian, Hebrew, Romanian, Danish, Czech, Indonesian, Korean, Norwegian, Polish, Brazilian Portuguese, Slovak, Ukrainian and Vietnamese. Windows checks other languages where it has them. Linux does not. `tests/spelling.e2e.test.js` checks this in the real program, with the offline checks.

The word lists are the files Electron publishes with version 45.8.3 (`src/spelling/files.json` has their SHA-256). The English ones are made from SCOWL. Their licences are beside them.

The lists for French, Italian, Russian, Dutch, Swedish, Persian and Romanian are also the files Electron publishes. Those for German, Spanish, Turkish, Greek, Hebrew and Danish are made from the makers' own files with Chromium's converter, and so are those for Czech, Indonesian, Korean, Norwegian, Polish, Brazilian Portuguese, Slovak, Ukrainian and Vietnamese, from the packages of Ubuntu 24.04. `src/spelling/more-languages.json` has their SHA-256 and licences, `README-more-languages.txt` has the notes of their makers, and the source files are in Brightdesk-Localization. `src/more-spelling.js` puts a list where the checker looks when its language is chosen.

Amharic, Arabic, Bengali, Burmese, Filipino, Finnish, Gujarati, Hausa, Hindi, Hungarian, Igbo, Kannada, Khmer, Malay, Malayalam, Marathi, Nepali, Punjabi, Sinhala, Swahili, Tamil, Telugu, Thai, Urdu, Yoruba and Zulu are checked by `src/own-spelling.js` on Windows and Linux, because the built-in checker has no good list for them. It runs Hunspell, the engine LibreOffice and Firefox use, in a thread of its own on this computer. `src/own-spelling/` has the engine, the lists and their licences, and each file's SHA-256 is checked before use. With these, 57 of the 60 languages have a word list. Chinese and Japanese have no words a list can check, so in such a text only the English words are checked. Brightdesk made twenty of these lists itself, from free word lists and the translations of free programs, because there was no good one; `src/own-spelling/README.txt` names every source. After one of these languages, the same engine also checks the next one with its built-in list, because a window cannot be given back to the checker of Windows completely. They know fewer words than the lists of larger languages, so they mark more right words as wrong, above all in long words that are joined together.

### Saved work after a sudden stop

`src/storage-durability.js` writes saved work to disk every second. Before this, work shown as saved could be lost if the program was forced to stop within a few seconds. Changes from the last second or so can still be lost.

### Linux installer names

Linux builds are named `…-x86_64.AppImage` and `…-amd64.deb`. The installer check and the in-product download expected `x64`, which is never produced, so the check failed and the download address was wrong. Both now use the real names.

### A window that stops

If the Lists window stops working, `src/frame/window-recovery.js` says so and offers **Restart** and **Close**. Before this, the window stayed blank without a word. Restart opens the window again with the saved work. Changes that had not been saved, with AutoSave off, may be lost, and the message says so. After three stops within two minutes, it also says what else to try. The message is in the language chosen for the menus, and in English if those words cannot be read. Nothing is sent anywhere.

`tests/window-recovery.e2e.test.js` stops the real window by force and looks for the saved work afterwards. It runs with the offline acceptance tests.

When a save fails, closing the window says so and keeps it open until the work is saved or the person chooses otherwise. The question is in the language chosen for the menus.

Saved work that cannot be read is never written over. Brightdesk Lists keeps the damaged copy on this computer, starts without it, says so in the chosen language and offers to save the copy as a file. The next damaged copy takes its place.

Brightdesk Lists remembers that it has opened saved work. If it later opens and finds none, it writes nothing, looks once more, then says so in the chosen language and offers to restart. Choosing to open without the work first keeps a copy of what is on the disk, in a folder beside it whose name starts with `Local Storage kept`.

### Language files after an update

The program used to refuse to start when the language file on the computer differed from its own, which every update with new wording would have caused. `src/language-pack-store.js` now replaces that file with the copy inside the program. A changed file is never used.

The English wording says "products" instead of "apps", like the other Brightdesk products. Translations have not changed.

### Building the Linux installer

The installer includes the Brightdesk Voice engine, which is compiled during the build. On Linux that needs the ALSA sound headers: `sudo apt-get install pkg-config libasound2-dev`. The installer workflows install them first. They are needed only to build the installer, not to use it.

### Mac install window and Linux software centres

The `.dmg` opens a window in the colours of the Brightdesk Lists icon. `scripts/make-mac-window.js` draws only the background, from `installer/mac-window/layout.js`; the icon in the window is the product's own. The window still needs to be looked at on a real Mac.

`installer/linux/org.brightdesk.lists.metainfo.xml` is what Linux software centres show about Brightdesk Lists. The `.deb` puts it in place. Screenshots and the release date are added when the first version is published. The menu entry on Linux is `org.brightdesk.lists.desktop`, and the open window belongs to it, so Linux shows the Lists icon for both.

### Installer icon

The Windows, macOS and Linux installers use the icon files in `installer/icons/`, made from `assets/branding/icons/lists.svg`. Sizes up to 48 pixels use a simpler drawing, so the icon stays clear on a taskbar. The finished installers still need to be looked at on a real Windows, macOS and Linux computer. The small Brightdesk logo, `assets/branding/mark.svg`, matches the new Brightdesk Office Suite icon: the same four panels on a deep ink tile. The 16 and 32 pixel Mac icons are stored in macOS's classic colour and mask form, because macOS can misread PNG pictures at those sizes. `tests/installer-icon.test.js` checks this, and the daily Mac job asks macOS itself to open every size.

### Recent work

The Files page of the Brightdesk Suite lists what was worked on last. For that, `src/recent-work.js` keeps the title and the time of up to 20 changed pieces of work in the folder `Brightdesk Recent Work`, beside this program's own data folder. The work itself is not copied and nothing leaves the computer. Deleted work is taken off the list.

Opening the program while it is already open now shows the open window. Two copies at once could not both save their work.


### Offline-first local Rust record search

Lists keeps record creation and editing, filtering, sorting, search, saving and reopening local. The ordinary list workflow must remain usable when the network is disconnected; online operations are optional and must not interrupt local data work.

For large lists, this branch connects the existing Rust N-API engine to the local record-search path. The native search is used only for at least 100 records with at least 5 MiB of searchable ASCII text. Column values, comments and file names are passed as separate bounded fields. Small lists, non-ASCII values, oversized input, native-module unavailability and errors keep the existing JavaScript search behaviour. The Rust function has no filesystem or network access.

Rust/JavaScript parity, benchmark benefit and packaged Windows/macOS/Linux runtime checks are tracked in `docs/OFFLINE_FIRST_IMPLEMENTATION_STATUS.md`. Code presence or a successful CI build alone is not a claim that all installed-platform workflows have been verified.

## Local Rust engine

Search first runs in JavaScript. For very large lists (at least 100 records and 5 MiB of plain English text) the local Rust engine is used, and it looks through the same words. On the test data Rust was about 10 times faster there. If the Rust engine cannot load, JavaScript does all the work and nothing is lost. Every installer build starts the packaged program and checks that Rust answers a search inside it, on Windows, macOS and Linux. Rust works only on this computer and has no network access.

### Shared local storage

Lists uses the pinned Brightdesk Common-Libs JSON storage helper from a checked-in local copy at `src/vendor/brightdesk-common-libs/json-storage.js`. The exact upstream commit and Git blob SHA are recorded in `src/vendor/brightdesk-common-libs/UPSTREAM.json`; the helper loads locally before `app.js` and does not fetch a package or connect to the network. Existing `brightdesk-docs-v3`, legacy `brightdesk-docs-v2` and `brightdesk-app-setup-v1` keys remain unchanged. Lists keeps ownership of its document data, save status and recovery behavior.

### Words in every language

The messages about saving, the keyboard shortcuts and dictation are shown in every menu language. They were written by an AI assistant and have not been checked by native speakers. `tests/shared-phrases.test.js` checks that no language lacks one.

### Readable text

The hint in an empty box can be read in light and dark mode (a contrast of at least 4.5 to 1). `tests/readable-text.test.js` checks this.

### Mac microphone permission

A signed Mac build blocks the microphone unless the installer declares it. `installer/entitlements.mac.plist` now does, so dictation and local voice conversion can ask for permission once the installers are signed. This has not been tested in a signed build, because signing credentials are not set up yet.

## Local voice conversion

Brightdesk Lists opens the shared Brightdesk Voice conversion manager from its own Electron shell. The manager imports compatible local VFRM model packages, records the user's licence and source-voice permission confirmations on this device, selects input/output devices, and starts or stops the native local conversion session. Dictation remains a separate speech-to-text feature.

The installer builds the pinned local RVC CPU host and matching oneDNN THREADPOOL runtime and packages them as native resources. No model weights or voice samples are bundled. Imported model assets have their own licences and consent requirements.

**Rollout status:** part of the current source, not yet in a released installer. Automated checks build the installers with the Voice engine inside on Windows x64, macOS universal and Linux x64. Converting a real voice with a licensed model, microphone and speakers has not been tested yet.

## Offline acceptance

`tests/offline-acceptance.e2e.test.js` opens the real Lists three times with the network turned off, using a new, empty profile each time. `tests/offline/network-recorder.js` blocks every connection that the main process or any window tries to make, and writes each attempt down. Brightdesk Notes, Pages, Sheets, Decks, Database and Forms use the same recorder. The Lists-specific steps are in `tests/offline/product-steps.js`: making a list, adding items through Add new item, and searching the list. The test checks that:

- the first-start agreement, a new list, a new item and installing a bundled language pack all work without a connection;
- adding items still saves while an update check fails, and the check can be tried again without restarting;
- after closing and reopening, all the items are still there and search finds them;
- no request carries the lists, and nothing tries to reach anywhere except the official update locations. In the current run, Lists made no network attempts at all.

It needs a display, so `npm test` skips it. To run it on Windows or macOS, use `BRIGHTDESK_OFFLINE_E2E=1 npm run test:offline`. On Linux, put `xvfb-run -a` in front. To keep the evidence files, set `BRIGHTDESK_OFFLINE_REPORT` to a folder. `.github/workflows/offline-acceptance.yml` runs the test on Windows, macOS and Linux for every change to Lists, and keeps the evidence for 30 days.

The test runs Lists from its source code.

### Offline acceptance on the installed program

`scripts/verify-installed-acceptance.js` runs the cases of the Brightdesk offline-first test matrix on the program the installer puts in place. `scripts/verify-installer.js` calls it for every installed form (Windows installer, macOS disk image and package, Linux deb package and AppImage), and the installer workflow keeps a report of every case for 30 days (the `Brightdesk-Lists-offline-evidence-<platform>` files of each run). The internet is replaced by a stand-in that refuses requests, or later lets a secure connection begin and hangs up, and keeps the first bytes of each request. It checks:

- OF-003: a list is made through Add new item, gets a number column through Add column and three items through the item form; one item is opened from its row and edited; the list is sorted by the new column, filtered by status and searched by name and by notes, and everything is kept on this computer. The bundled speech model starts, processes one second of generated sound and stops without any network request; it produces no words from synthetic sound, so speech recognition itself is not verified (the test computers have no microphone);
- the same work is all there after the program is stopped without warning and opened again;
- OF-004: an Excel file is read by the installed program and becomes a new list through its own "New list from a file" window, and search finds its items. The file reaches the program through the template library, put in place by the product's own library code, and also through the Import button and the system's Open window, which the check answers inside the program's main process; that list is kept and the file is left unchanged. The Export button then writes the list as a CSV file through the system's Save window, which the check answers inside the program's main process (reached with `--inspect`, so nothing in Lists changes for the test), and the file is read back from disk with the new column and every item;
- OF-005: a template import stopped at its write boundary (the half-written `.staging` folder the library leaves before its final move) and an entry with its description cut short are not offered, and the complete template still opens. The lists themselves live in Chromium's local storage, whose journal cannot be stopped at a chosen byte from outside;
- OF-007 and OF-008: an optional font download and the update check fail cleanly offline while an item added meanwhile is saved; after reconnecting, nothing is repeated by itself and asking for new fonts works again without a restart;
- OF-010: unique marker words in list and column names, items, the Excel file name and folders appear in no request, and only the update and Brightdesk-Fonts addresses are asked for (the fonts one only after a font is asked for);
- OF-011: bundled fonts and language packs work offline and a language that is not provided gives only its own message. A wrong word typed in a text box gets a correction from the right-click menu;
- OF-012: lists kept under the earlier storage name (`brightdesk-docs-v2`) are read offline and saved under the current one after a change.

`tests/installed-acceptance.test.js` proves the stand-in internet catches customer words in an address, a header or the start of a secure connection, and that the Excel file and the interrupted template import behave as the check expects. Brightdesk Lists offers no online language-resource download, and the update check is not yet configured in these builds, so a real update feed failing has not been tested, and the offline-first status stays **In progress**.

The check ends the program at once, like a power cut, and waits until it has really ended. Windows can report an error when a part of the program has just closed by itself; that alone no longer fails the check. `tests/installed-check-clean-up.test.js` proves this, and that a program still running after 15 seconds does fail it.

## The former Suite

Brightdesk Lists is a product of its own. The former Suite's welcome page, product list and product centre have been removed. If saved settings cannot be read, Lists still opens. The hidden screens of the other nine products and the code behind them have been removed too. Work that an earlier version saved for them is kept on the computer as it was.

## While the window opens

Nothing is drawn until the Brightdesk Lists window has started. Before this, the page the window is built from showed for a moment each time the window opened.

## When the checks run

Every check runs on every change to Brightdesk Lists, on Windows, on macOS (Apple silicon and an Intel Mac) and on Linux: the tests, and the installers, which are built, installed and used offline, with their voice parts. The same checks also run once a day, early in the morning Sydney time, and in runs started by hand. A release builds and checks its own installers and their voice parts before anything is published. The owner asked for no check to be skipped, so a change can wait longer for GitHub's machines.

### App folder tests and build output

The app folder script and its tests copy the repository into ten folders. They leave out `rust/target` and the built `native/*.node`, which git never keeps. After `npm run rust:check` the Rust build folder is about 270 MB, and copying it ten times made the same tests run past the 15-minute CI limit in Brightdesk Sheets on 28 December 2026.

### Intel Mac installed-app acceptance

The installed-app import check opens the newly created list from the sidebar and waits until it is active before searching its imported items. This avoids treating a list-selection transition as a failed search on slower Intel Mac runners. The named `fix/intel-mac-import-acceptance-2026-12-31` repair pull request runs the Apple Silicon installer matrix and the separate Intel Mac check; ordinary pull requests keep the normal Windows/Linux matrix, and scheduled or manually started runs cover all three desktop platforms.

### Dependency security note

The build-time `js-yaml` dependency is locked to patched version `4.3.3` to address GHSA-2xrw-5p2q-h55j. Electron Builder remains pinned at `26.18.1`. This is a dependency and lockfile security update only; it does not change the product UI, customer data formats or application workflows.

## Ready to type in straight away

Brightdesk Lists shows your work before the computer has finished listing its fonts, which can take many seconds. What you type meanwhile stays when the fonts arrive. `tests/slow-start.e2e.test.js` covers it in the real product.

