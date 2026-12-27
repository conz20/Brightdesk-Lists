// What can be printed, and what then lands on the paper. The Print page itself is tested in Brightdesk-Printing.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { create } = require('../src/lists-print.js');

const make = (tag, { text, ...more } = {}, children = []) => ({ tag, text, style: {}, children, ...more });
const cells = [];
const printTable = (headings, rows) => ({ tag: 'table', headings, rows, style: {}, querySelectorAll: () => cells });
const ids = printing => printing.scopes().map(scope => scope.id);
const texts = parts => parts.filter(part => part.text).map(part => part.text);

test('every choice has a word in every language', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/lists-print.js'), 'utf8');
  const shown = [...source.matchAll(/\b(?:caption|note): '((?:[^'\\]|\\.)+)'/g)].map(match => match[1]);
  assert.ok(shown.length >= 3);
  const folder = path.join(__dirname, '../src/window-words');
  for (const file of fs.readdirSync(folder)) {
    const words = JSON.parse(fs.readFileSync(path.join(folder, file), 'utf8'));
    for (const english of shown) assert.ok(words[english], `${file}: ${english}`);
  }
});

const list = {
  title: 'Jobs',
  description: 'For May',
  columns: [
    { id: 'a', name: 'Job' },
    { id: 'b', name: 'Due' },
    { id: 'c', name: 'Hidden' }
  ],
  items: [
    { id: '1', values: { a: 'Paint', b: '2026-12-24', c: 'x' } },
    { id: '2', values: { a: 'Sweep', b: '', c: 'y' } },
    { id: '3', values: { a: 'Filtered', b: '', c: 'z' } }
  ]
};
function start({ ticked = [], open = list } = {}) {
  return create({
    make,
    printTable,
    current: () => open,
    columnsOf: now => now.columns.slice(0, 2),
    shownItems: now => now.items.slice(0, 2),
    chosen: () => ticked,
    textOf: (column, item) => item.values[column.id],
    totalsRow: () => null
  });
}

test('chosen items are only offered while something is ticked', () => {
  assert.deepEqual(ids(start()), ['shown', 'all', 'details']);
  assert.deepEqual(ids(start({ ticked: ['2'] })), ['shown', 'chosen', 'all', 'details']);
  assert.deepEqual(ids(start({ open: null })), []);
});

test('what is on show, what is ticked and everything are different papers', () => {
  const printing = start({ ticked: ['2'] });
  const table = id => (printing.choose(id), printing.printed().at(-1));
  assert.deepEqual(
    table(null).rows.map(row => row[0]),
    ['Paint', 'Sweep']
  );
  assert.deepEqual(table('chosen').rows, [['Sweep', '']]);
  assert.deepEqual(table('all').headings, ['Job', 'Due', 'Hidden']);
  assert.equal(table('all').rows.length, 3);
  // A date never breaks over two lines.
  assert.equal(table('shown').rows[0][1], '2026\u201112\u201124');
});

test('a wide list starts on its side, and details stand upright', () => {
  const wide = { ...list, columns: Array.from({ length: 7 }, (_, at) => ({ id: String(at), name: String(at) })) };
  const lies = open =>
    start({ open })
      .scopes()
      .map(scope => scope.landscape);
  assert.deepEqual(lies(list), [false, false, false]);
  assert.deepEqual(lies(wide), [false, true, false]);
});

test('details give every column of each item, or of the ticked ones', () => {
  const printing = start();
  printing.choose('details');
  assert.deepEqual(texts(printing.printed()), ['Jobs', 'For May', 'Paint', 'Sweep']);
  assert.deepEqual(printing.printed()[3].rows, [
    ['Due', '2026-12-24'],
    ['Hidden', 'x']
  ]);
  const one = start({ ticked: ['2'] });
  one.choose('details');
  assert.deepEqual(texts(one.printed()), ['Jobs', 'For May', 'Sweep']);
});
