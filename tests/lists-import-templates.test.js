'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { readTableFile } = require('../src/table-file.js');
const reader = require('../src/table-import.js');
const importing = require('../src/lists-import.js');
const templates = require('../src/lists-templates.js');
const reminders = require('../src/lists-reminders.js');
const lists = require('../src/lists-service.js');

/* ---------- files ---------- */
const ROWS = [
  ['Ref', 'Job', 'Stage', 'Cost', 'Start', 'Done', 'Assigned to'],
  ['007', 'Dig beds', 'Open', '$1,200.50', '21/12/2026', 'yes', 'Amara'],
  ['008', 'Paint gate', 'Closed', '$80', '3/1/2027', 'no', 'Bruno'],
  ['009', '', 'Open', '', '', '', 'Amara'],
  ['010', 'Order soil', 'Open', '$5', '4/1/2027', 'no', 'Chidi'],
  ['011', 'Fix tap', 'Closed', '$15', '5/1/2027', 'yes', 'Amara'],
  ['012', 'Mend fence', 'Open', '$25', '6/1/2027', 'yes', 'Bruno']
];
const plan = () => importing.plan(reader, ROWS, { names: true, order: 'dmy' });

test('each column of a file gets a fitting kind, and one of them names the items', () => {
  assert.deepEqual(
    plan().columns.map(column => [column.name, column.type]),
    [
      ['Ref', 'text'],
      ['Job', 'title'],
      ['Stage', 'choice'],
      ['Cost', 'currency'],
      ['Start', 'date'],
      ['Done', 'yesno'],
      ['Assigned to', 'person']
    ]
  );
});

test('a file becomes a list with its own columns and every item', () => {
  const list = importing.toList(lists, reader, {
    name: 'Jobs',
    currency: 'AUD',
    ...plan()
  });
  assert.deepEqual(
    list.columns.map(column => column.name),
    ['Job', 'Ref', 'Stage', 'Cost', 'Start', 'Done', 'Assigned to']
  );
  assert.deepEqual(list.columns[2].options, ['Open', 'Closed']);
  assert.equal(list.items.length, 6);
  const read = item => list.columns.map(column => item.values[column.id]);
  assert.deepEqual(read(list.items[0]), ['Dig beds', '007', 'Open', 1200.5, '2026-12-21', true, 'Amara']);
  assert.deepEqual(read(list.items[2]), ['Untitled', '009', 'Open', '', '', false, 'Amara']);
  assert.equal(new Set(list.items.map(item => item.id)).size, 6);
});

test('columns can be left out or given another kind', () => {
  const changed = plan();
  changed.columns[0].type = '';
  changed.columns[2].type = 'text';
  const list = importing.toList(lists, reader, { name: 'Jobs', ...changed });
  assert.equal(list.columns.length, 6);
  assert.equal(list.columns[1].type, 'text');
  changed.columns.forEach(column => (column.type = ''));
  assert.throws(() => importing.toList(lists, reader, { name: 'Jobs', ...changed }), /name of each item/i);
});

test('email addresses that come back stay words', () => {
  const rows = [['Name', 'Mail'], ...Array.from({ length: 6 }, (_, at) => [`Thing ${'abcdef'[at]}`, 'shop@example.com'])];
  assert.equal(importing.plan(reader, rows, { names: true }).columns[1].type, 'text');
});

test('long words with several lines are kept as they are', () => {
  const rows = [
    ['Name', 'About'],
    ['Shed', 'One\nTwo']
  ];
  const list = importing.toList(lists, reader, {
    name: 'X',
    ...importing.plan(reader, rows, { names: true })
  });
  assert.equal(list.columns[1].type, 'memo');
  assert.equal(list.items[0].values[list.columns[1].id], 'One\nTwo');
});

test('thousands of items are brought in quickly', () => {
  const rows = [['Name', 'Amount'], ...Array.from({ length: 20000 }, (_, at) => [`Item ${at}`, String(at)])];
  const started = Date.now();
  const list = importing.toList(lists, reader, {
    name: 'X',
    ...importing.plan(reader, rows, { names: true })
  });
  assert.equal(list.items.length, 20000);
  assert.ok(Date.now() - started < 4000);
});

test('a CSV file goes all the way from the disk into a list', async () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'lists-import-'));
  try {
    const file = path.join(folder, 'stock.csv');
    fs.writeFileSync(file, 'Thing,Amount\r\n"Pots, large",12\r\nSpades,3\r\n');
    const { title, sheets } = await readTableFile(file);
    const list = importing.toList(lists, reader, {
      name: title,
      ...importing.plan(reader, sheets[0].rows, { names: true })
    });
    assert.equal(list.title, 'stock');
    assert.deepEqual(
      list.items.map(item => Object.values(item.values)),
      [
        ['Pots, large', 12],
        ['Spades', 3]
      ]
    );
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
});

/* ---------- templates ---------- */
test('every template makes a list that works straight away', () => {
  assert.ok(templates.all.length >= 12);
  assert.equal(new Set(templates.all.map(item => item.id)).size, templates.all.length);
  for (const template of templates.all) {
    const list = templates.build(lists, template.id, { title: template.name });
    assert.equal(list.items.length, 0, `${template.name} starts empty`);
    assert.ok(list.columns.length >= 5, template.name);
    const known = new Set(list.columns.map(column => column.id));
    for (const rule of [...(list.rules || []), ...(list.reminders || [])]) assert.ok(known.has(rule.column), `${template.name}: ${rule.column}`);
    for (const rule of list.rules || []) {
      const column = list.columns.find(item => item.id === rule.column);
      assert.ok(Object.hasOwn(lists.testsFor(column), rule.is), `${template.name}: ${rule.is}`);
      if (column.options && rule.value) assert.ok(column.options.includes(rule.value), `${template.name}: ${rule.value}`);
    }
    for (const view of list.views || []) for (const id of [view.group, view.sort?.column].filter(Boolean)) assert.ok(known.has(id), template.name);
    const withItem = lists.addItem(list, { values: { title: 'First' } });
    assert.equal(withItem.items[0].values.title, 'First');
  }
});

test('a list can be copied without its items', () => {
  let list = templates.build(lists, 'stock', { title: 'Shop' });
  list = lists.addItem(list, { values: { title: 'Pots' } });
  const copy = lists.copyList(list, 'Shed');
  assert.equal(copy.title, 'Shed');
  assert.notEqual(copy.id, list.id);
  assert.equal(copy.items.length, 0);
  assert.deepEqual(copy.columns, list.columns);
  assert.equal(list.items.length, 1);
});

/* ---------- pictures and places ---------- */
test('pictures and places are columns of their own', () => {
  let list = lists.addColumn(lists.createList({ title: 'Shop' }), { name: 'Photo', type: 'picture' }, { id: 'photo' });
  list = lists.addColumn(list, { name: 'Where', type: 'location' }, { id: 'where' });
  const photo = { id: 'f1', name: 'pots.png', size: 10, type: 'image/png' };
  list = lists.addItem(
    list,
    {
      values: {
        title: 'Pots',
        photo: { ...photo, path: 'C:/pots.png' },
        where: ' Shed 2 '
      }
    },
    { id: 'a' }
  );
  list = lists.addItem(list, { values: { title: 'Spade' } }, { id: 'b' });
  assert.deepEqual(list.items[0].values.photo, photo);
  assert.equal(list.items[0].values.where, 'Shed 2');
  assert.equal(lists.show(list.columns.at(-2), photo), 'pots.png');
  assert.deepEqual(lists.filesIn([list]), ['f1'], 'the picture is not tidied away');
  assert.deepEqual(
    lists.fitting(list, list.items, [{ column: 'photo', is: 'empty' }]).map(item => item.id),
    ['b']
  );
  assert.deepEqual(
    lists.filterItems(list, { query: 'shed' }).map(item => item.id),
    ['a']
  );
  assert.deepEqual(
    lists.sortItems(list.items, 'photo').map(item => item.id),
    ['a', 'b']
  );
  assert.throws(() => lists.updateItem(list, 'b', { values: { photo: 'x.png' } }), /picture/i);
});

/* ---------- reminders ---------- */
function bills() {
  let list = lists.createList({ title: 'Bills' }, { id: 'l' });
  for (const [id, date, status] of [
    ['soon', '2026-12-22', 'Not started'],
    ['paid', '2026-12-22', 'Done'],
    ['later', '2027-02-01', 'Not started'],
    ['old', '2026-11-01', 'Not started']
  ])
    list = lists.addItem(list, { values: { title: id, 'due-date': date, status } }, { id });
  return lists.setReminders(list, [{ column: 'due-date', before: 2, time: '09:00' }]);
}

test('a reminder comes the chosen number of days before, at the chosen time', () => {
  const ids = (now, shown) => reminders.due([bills()], now, new Set(shown)).map(({ item }) => item.id);
  assert.deepEqual(ids('2026-12-20T08:59'), []);
  assert.deepEqual(ids('2026-12-20T09:00'), ['soon'], 'finished and long past items are left out');
  const [{ key }] = reminders.due([bills()], '2026-12-20T09:00', new Set());
  assert.deepEqual(ids('2026-12-20T10:00', [key]), [], 'it is shown once');
  assert.deepEqual(ids('2026-12-24T10:00'), ['soon'], 'one that was missed still comes');
});

test('an item that is ticked as paid or done does not remind', () => {
  const list = templates.build(lists, 'costs', { title: 'Bills' });
  const add = (from, title, paid) => lists.addItem(from, { values: { title, paid, due: '2026-12-21' } }, { id: title });
  const both = add(add(list, 'Rent', true), 'Power', false);
  assert.deepEqual(
    reminders.due([both], '2026-12-20T10:00', new Set()).map(({ item }) => item.id),
    ['Power']
  );
});

test('a reminder says what it is about, and many become one', () => {
  const found = reminders.due([bills()], '2026-12-20T09:00', new Set());
  assert.deepEqual(reminders.notes(found, '2026-12-20'), [
    {
      list: 'l',
      item: 'soon',
      title: 'soon',
      body: 'Due date is in 2 days. Bills'
    }
  ]);
  const many = Array.from({ length: 6 }, () => found[0]);
  assert.deepEqual(reminders.notes(many, '2026-12-20'), [
    {
      list: 'l',
      item: '',
      title: 'Bills',
      body: '6 items have a date coming up or passed.'
    }
  ]);
});

test('reminder rules are checked, and go when their column goes', () => {
  const list = lists.addColumn(bills(), { name: 'Review', type: 'date' }, { id: 'review' });
  assert.throws(() => lists.setReminders(list, [{ column: 'title', before: 0, time: '09:00' }]), /date column/i);
  assert.throws(() => lists.setReminders(list, [{ column: 'review', before: -1, time: '09:00' }]), /days/i);
  assert.throws(() => lists.setReminders(list, [{ column: 'review', before: 1, time: '25:00' }]), /time/i);
  const both = lists.setReminders(list, [...list.reminders, { column: 'review', before: 0, time: '08:00' }]);
  assert.equal(lists.deleteColumn(both, 'review').reminders.length, 1);
});
