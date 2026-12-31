'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { BUILTIN_LANGUAGES, LISTS_TRANSLATION_KEYS, validateWindowWords } = require('../src/language-service');

const src = path.join(__dirname, '..', 'src');
// Windows checkouts can end lines with \r\n; the checks below look for \n.
const read = (...parts) => fs.readFileSync(path.join(src, ...parts), 'utf8').replace(/\r\n/g, '\n');
const wordsOf = code => validateWindowWords(JSON.parse(read('window-words', `${code}.json`)));
const translated = BUILTIN_LANGUAGES.filter(language => !language.code.startsWith('en-'));
const blanks = text => [...text.matchAll(/\{\w+\}/g)].map(match => match[0]).sort();

function translatorFor(code) {
  const window = {};
  vm.runInNewContext(read('window-words.js'), { window, document: {}, WeakMap, Set });
  return window.BrightdeskWindowWords.makeTranslator(wordsOf(code));
}

test('every language has every word of the window, with the same blanks', () => {
  const expected = Object.keys(wordsOf('fr-FR')).sort();
  assert.ok(expected.length > 200);
  for (const { code } of translated) {
    const words = wordsOf(code);
    assert.deepEqual(Object.keys(words).sort(), expected, code);
    for (const [english, shown] of Object.entries(words)) assert.deepEqual(blanks(shown), blanks(english), `${code}: ${english}`);
  }
  assert.deepEqual(fs.readdirSync(path.join(src, 'window-words')).filter(file => !file.startsWith('en-')).sort(), translated.map(language => language.file).sort());
});

test('the newer languages have every word of the language page', () => {
  for (const { code, file } of translated) {
    const { translations, direction } = JSON.parse(read('languages', file));
    // Lists shows the English word, translated by the window, for the two the first languages lack.
    if (!['fr-FR', 'de-DE', 'es-ES'].includes(code)) assert.deepEqual(LISTS_TRANSLATION_KEYS.filter(key => !translations[key]?.trim()), [], code);
    assert.equal(direction, ['ar-SA', 'ur-PK', 'fa-IR', 'he-IL'].includes(code) ? 'rtl' : 'ltr');
  }
});

test('numbers and shortcuts are kept when a word is translated', () => {
  const say = translatorFor('de-DE');
  assert.equal(say('is Yes'), 'ist Ja');
  assert.equal(say('3 of 12 records'), '3 von 12 Datensätzen');
  assert.equal(say('New list (Ctrl+Shift+N)'), 'Neue Liste (Ctrl+Shift+N)');
});

test('messages are translated, and names in them stay as they were written', () => {
  const say = translatorFor('de-DE');
  assert.equal(say('3 items moved to the recycle bin'), '3 Elemente in den Papierkorb verschoben');
  assert.equal(say('1 item changed'), '1 Element geändert');
  assert.equal(say('12 items brought in to Book club picks'), '12 Elemente in Book club picks übernommen');
  assert.equal(say('Choose some items first'), 'Wählen Sie zuerst Elemente aus');
  assert.equal(say('Nothing to undo'), 'Nichts rückgängig zu machen');
  assert.equal(say('Brightdesk Lists 0.2.0 is available. Download the update when you are ready.'), 'Brightdesk Lists 0.2.0 ist verfügbar. Laden Sie das Update herunter, wenn Sie bereit sind.');
});

test('the computer’s own small windows ask in the chosen language', () => {
  const asked = [];
  const window = { confirm: message => { asked.push(message); return true; } };
  const document = { querySelectorAll: () => [], body: {} };
  class MutationObserver { observe() {} disconnect() {} }
  vm.runInNewContext(read('window-words.js'), { window, document, WeakMap, Set, MutationObserver });
  const question = 'Delete this comment?';
  assert.equal(window.confirm(question), true);
  window.BrightdeskWindowWords.setWords(wordsOf('ja-JP'));
  window.confirm(question);
  window.BrightdeskWindowWords.setWords({});
  window.confirm(question);
  assert.deepEqual(asked, [question, 'このコメントを削除しますか？', question]);
});

test('words that are not from the window stay as they are', () => {
  const say = translatorFor('de-DE');
  for (const own of ['Holiday plans', 'Table of the week', 'constructor', 'toString']) assert.equal(say(own), own);
});

test('items, columns and list names are never translated, except in the toolbar', () => {
  assert.match(read('window-words.js'), /if \(ownWords\.has\(node\.data\.trim\(\)\) && !parent\.closest\('#ribbon-tabs, #toolbar'\)\) return;/);
  assert.match(read('app.js'), /english\[key\]\]\)\), wordsInLists\);/);
  assert.match(read('frame', 'frame-window.js'), /if \(own\) item\.dataset\.ownWords = '';/);
});

test('every typed word of a list and its items is counted as somebody\'s own', () => {
  const source = read('app.js');
  const body = source.slice(source.indexOf('function wordsInLists() {'), source.indexOf('\n}\n', source.indexOf('function wordsInLists() {')) + 3);
  const lists = [{ id: 'l1', title: 'Reminders', description: 'Board', theme: 'green',
    columns: [{ id: 'c1', name: 'Filter', type: 'choice', options: ['Low', 'High'] }],
    views: [{ id: 'v1', name: 'Calendar', kind: 'items', filters: [{ column: 'c1', is: 'is', value: 'Done' }] }],
    items: [{ id: 'i1', values: { c1: 'Gallery', c2: 'Rename' } }] }];
  const found = vm.runInNewContext(`${body}; wordsInLists()`, { allLists: () => lists, Set });
  for (const word of ['Reminders', 'Board', 'Filter', 'Low', 'High', 'Calendar', 'Done', 'Gallery', 'Rename']) assert.ok(found.has(word), word);
  for (const word of ['l1', 'c1', 'v1', 'i1', 'choice', 'items', 'is', 'green']) assert.ok(!found.has(word), word);
});

test('shortcuts do not depend on the language that is shown', () => {
  assert.match(read('frame', 'shortcuts.js'), /const captionOf = button => englishOf\(/);
});

test('a button that the window translated keeps its own English name', () => {
  const window = {};
  const listeners = {};
  const text = { nodeType: 3, data: 'Data', parentElement: null };
  const button = { nodeType: 1, tagName: 'BUTTON', closest: () => null, matches: () => false, hasAttribute: () => false, getAttribute: () => null, get textContent() { return text.data; } };
  text.parentElement = button;
  const walker = () => { const nodes = [text]; return { nextNode() { this.currentNode = nodes.shift(); return Boolean(this.currentNode); } }; };
  const document = { body: {}, createTreeWalker: walker, querySelectorAll: selector => (selector === '#ribbon-tabs' ? [button] : []) };
  class MutationObserver { observe() { listeners.on = true; } disconnect() {} }
  vm.runInNewContext(read('window-words.js'), { window, document, MutationObserver, Node: { TEXT_NODE: 3, ELEMENT_NODE: 1 }, NodeFilter: { SHOW_ELEMENT: 1, SHOW_TEXT: 4 } });
  // 'Data' is the Italian word for Date, and also the English name of this tab.
  window.BrightdeskWindowWords.setWords({ ...wordsOf('it-IT'), Data: 'Dati' }, { Data: 'Date' });
  assert.equal(text.data, 'Dati');
  assert.equal(window.BrightdeskWindowWords.nameOf(button), 'Data');
});


test('the words of the Home page and its start-up setting are translated', () => {
  const say = translatorFor('de-DE');
  assert.equal(say('Start from nothing'), 'Bei null anfangen');
  assert.equal(say('Start up'), 'Start');
  assert.equal(say('Show the Home page when Brightdesk Lists starts'), 'Beim Start von Brightdesk Lists die Startseite zeigen');
});

test('every tip written in the Lists window has a word in every language', () => {
  assert.equal(translatorFor('de-DE')('New list from a file'), 'Neue Liste aus einer Datei');
  // Ready-made content and stored names are not window words.
  const otherFiles = new Set([]);
  const notWords = new Set(['x']);
  const tips = new Set();
  for (const file of fs.readdirSync(src).filter(name => /^lists-/.test(name) && name.endsWith('.js') && !otherFiles.has(name))) {
    for (const match of read(file).matchAll(/\b(?:hint|title|tip):\s*'((?:[^'\\]|\\.)+)'/g)) {
      const text = match[1].replace(/\\'/g, "'").replace(/ \((?:Ctrl|Alt|Shift|F\d)[^)]*\)$/, '');
      if (/[a-z]/.test(text) && !notWords.has(text)) tips.add(text);
    }
  }
  assert.ok(tips.size > 5, `only ${tips.size} tips found`);
  for (const { code } of translated) {
    const words = wordsOf(code);
    assert.deepEqual([...tips].filter(tip => !Object.hasOwn(words, tip)), [], code);
  }
});

test('the start page and every template are shown in every language', () => {
  const { items } = require('../src/lists-templates.js');
  const shown = ['Start new', 'Start from nothing', 'Templates', 'More templates', 'Search for templates', 'What is inside', 'Create'];
  for (const item of items) shown.push(item.name, item.group, item.about, ...(item.inside || []));
  assert.ok(items.length > 5, `only ${items.length} templates`);
  for (const language of translated) {
    const words = wordsOf(language.code);
    for (const english of shown) if (english) assert.ok(words[english], `${language.code}: no word for ${english}`);
  }
  assert.equal(translatorFor('de-DE')('Gift ideas'), 'Geschenkideen');
});

test('menus, panels and short template lines found by the deeper German check are shown in every language', () => {
  const shown = ["Save this list as CSV…"];
  const source = require('node:fs').readFileSync(require('node:path').join(__dirname, '../src/lists-templates.js'), 'utf8');
  for (const m of source.matchAll(/\babout:\s*'((?:[^'\\]|\\.)*)'/g)) shown.push(m[1].replace(/\\'/g, "'"));
  assert.ok(shown.length > 5, `only ${shown.length} lines found`);
  for (const language of translated) {
    const words = wordsOf(language.code);
    for (const english of shown) assert.ok(words[english], `${language.code}: no word for ${english}`);
  }
});

test('the Print page and the File pages are shown in every language', () => {
  const shown = new Set([
    // Wording that is put together while the program runs.
    'Print all pages',
    'Print the page in the preview',
    'Type the page numbers',
    'Only print odd pages',
    'Only print even pages',
    '{count} page per sheet',
    '{count} pages per sheet',
    'of {count}',
    'Top and bottom {number} cm, sides {number2} cm',
    'Show the Home page when {name} starts'
  ]);
  const settings = /frame\.start\(\{[\s\S]*?\n {2,4}\}\);/.exec(read('lists-window.js'))[0];
  const sources = [
    settings,
    ...[
      ['vendor', 'brightdesk-printing', 'desktop', 'print-page.js'],
      ['vendor', 'brightdesk-printing', 'desktop', 'print-settings.js'],
      ['frame', 'file-area.js']
    ].map(file => read(...file))
  ];
  for (const source of sources) {
    for (const [, literal] of source.matchAll(/(?:\b(?:caption|about|action|note|title|placeholder|label):|\w+: \[|\b(?:say|box|setAttribute\('aria-label',|setAttribute\('title',)\(?)\s*'((?:[^'\\]|\\.)+)'/g)) {
      const words = literal.replace(/\\'/g, "'");
      if (/^[A-Z].*[a-z]{2}/.test(words)) shown.add(words);
    }
  }
  // These papers have the same name everywhere.
  for (const paper of ['Letter', 'Legal', 'Tabloid']) shown.delete(paper);
  assert.ok(shown.size > 60, `only ${shown.size} phrases found`);
  for (const { code } of translated) {
    const words = wordsOf(code);
    assert.deepEqual(
      [...shown].filter(english => !Object.hasOwn(words, english)),
      [],
      code
    );
  }
  const say = translatorFor('de-DE');
  assert.equal(say('1 page per sheet'), '1 Seite pro Blatt');
  assert.equal(say('21 cm x 29.7 cm'), '21 × 29.7 cm');
  assert.equal(say('Pages per sheet: 4 pages per sheet'), 'Seiten pro Blatt: 4 Seiten pro Blatt');
  assert.equal(say('Show the Home page when Brightdesk Lists starts'), 'Beim Start von Brightdesk Lists die Startseite zeigen');
});

test('the Fonts window is shown in every language, and names of fonts stay as they are', () => {
  const ui = ['font-menu.mjs', 'font-preview.mjs', 'font-picker.mjs', 'shared.mjs'].map(file => read('vendor', 'brightdesk-type-preview', 'ui', file)).join('\n');
  const shown = new Set(['All fonts', 'Online fonts', 'Installed', 'In all programs on this computer', 'All categories', 'Any language', 'Sans Serif', 'Serif', 'Display', 'Handwriting', 'Monospace', 'Other', 'System Fonts', 'No fonts match these choices.']);
  for (const [, words] of ui.matchAll(/(?:\btext:|placeholder:|'aria-label':|\bbutton\(|\brow\(|title: onDownload \?|label:) '([A-Z][^']+)'/g)) shown.add(words);
  for (const [, words] of ui.matchAll(/(?:\w{4}|MONO|SOFT|WONK): '([A-Z][a-z]+(?: size)?)'/g)) shown.add(words);
  assert.ok(shown.size > 40, `only ${shown.size} phrases found`);
  for (const { code } of translated) {
    const words = wordsOf(code);
    assert.deepEqual(
      [...shown].filter(english => !Object.hasOwn(words, english)),
      [],
      code
    );
  }
  const source = read('window-words.js');
  for (const own of ['.bd-list-name', '.bd-title', '.bd-specimen', '.bd-controls option', '.bd-style-row h3', '.bd-compare-row h3']) assert.ok(source.includes(own), own);
  const say = translatorFor('de-DE');
  assert.equal(say('Sans Serif · 18 styles'), 'Serifenlos · 18 Schnitte');
  assert.equal(say('Online · Handwriting'), 'Online · Handschrift');
  assert.equal(say('2,153 fonts'), '2,153 Schriftarten');
  assert.equal(say('Sunrise, Online'), 'Sunrise, online');
  assert.equal(say('Downloading Inter Tight… 40%'), 'Inter Tight wird heruntergeladen … 40 %');
});

test('the font list and the size list are found in every language', () => {
  const [, fonts, sizes] = /data-font-menus="([^"]+)" data-size-menus="([^"]+)"/.exec(read('index.html'));
  // A label is translated, so a menu that is looked for by its label is only found in English.
  assert.doesNotMatch(fonts + sizes, /aria-label|title/);
  assert.match(fonts, /select\[data-font-menu='font'\]/);
  assert.match(sizes, /select\[data-font-menu='size'\]/);
  for (const menu of ['font', 'size']) {
    assert.ok(read('lists-window.js').includes(`dataset.fontMenu = '${menu}';`), menu);
    // The menus also show the font and size of what is open.
    assert.ok(read('app.js').includes(`select[data-font-menu="${menu}"]`), menu);
  }
});

test('in Arabic, words start next to their icon', () => {
  assert.match(read('lists-window.css'), /\[dir="rtl"\] :is\(\.bd-file-row, \.bd-print-box[^}]*text-align: right/);
});
