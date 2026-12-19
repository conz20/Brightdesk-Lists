'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const lists = require('../src/lists-service.js');
const views = require('../src/lists-views.js');

function stock() {
  let list = lists.createList({ title: 'Stock' }, { id: 'l' });
  list = lists.addColumn(list, { name: 'Amount', type: 'number' }, { id: 'amount' });
  list = lists.addColumn(list, { name: 'Cost', type: 'currency', currency: 'EUR' }, { id: 'cost' });
  list = lists.addColumn(list, { name: 'Ordered', type: 'yesno' }, { id: 'ordered' });
  list = lists.addColumn(list, { name: 'Who', type: 'person' }, { id: 'who' });
  list = lists.addItem(
    list,
    {
      values: {
        title: 'Pots',
        amount: '12',
        cost: '4.5',
        ordered: true,
        who: 'Amara Okafor'
      }
    },
    { id: 'a' }
  );
  list = lists.addItem(
    list,
    {
      values: {
        title: 'Seeds',
        amount: 0,
        cost: '',
        who: 'Bruno Silva',
        'due-date': '2026-12-18'
      }
    },
    { id: 'b' }
  );
  return lists.addItem(list, { values: { title: 'Spades', amount: 3, cost: 20, ordered: 'true' } }, { id: 'c' });
}
const ids = items => items.map(item => item.id);
const column = (list, id) => list.columns.find(item => item.id === id);
const today = '2026-12-20';

test('numbers, money, ticks and people are kept as what they are', () => {
  const [pots, seeds] = stock().items;
  assert.deepEqual([pots.values.amount, pots.values.cost, pots.values.ordered, pots.values.who], [12, 4.5, true, 'Amara Okafor']);
  assert.deepEqual([seeds.values.amount, seeds.values.cost, seeds.values.ordered], [0, '', false]);
  assert.throws(() => lists.updateItem(stock(), 'a', { values: { amount: 'lots' } }), /Amount needs a number/);
});

test('a required number can be zero but not empty', () => {
  const list = lists.addColumn(lists.createList({ title: 'X' }), { name: 'Count', type: 'number', required: true }, { id: 'n' });
  assert.equal(lists.addItem(list, { values: { title: 'A', n: 0 } }).items[0].values.n, 0);
  assert.throws(() => lists.addItem(list, { values: { title: 'A', n: '' } }), /Count is required/);
});

test('values are shown the way a person reads them', () => {
  const list = stock();
  const show = (id, value) => lists.show(column(list, id), value);
  assert.match(show('cost', 4.5), /€.*4[.,]50|4[.,]50.*€/);
  assert.deepEqual([show('ordered', true), show('ordered', false), show('amount', 0), show('amount', '')], ['Yes', 'No', '0', '']);
});

test('numbers are sorted by size, with empty boxes last either way', () => {
  const { items } = stock();
  assert.deepEqual(ids(lists.sortItems(items, 'amount', 'asc')), ['b', 'c', 'a']);
  assert.deepEqual(ids(lists.sortItems(items, 'cost', 'asc')), ['a', 'c', 'b']);
  assert.deepEqual(ids(lists.sortItems(items, 'cost', 'desc')), ['c', 'a', 'b']);
});

test('filters work on every kind of column, and all of them have to fit', () => {
  const list = stock();
  const only = (...filters) => ids(lists.fitting(list, list.items, filters, today));
  assert.deepEqual(only({ column: 'amount', is: 'more', value: '2' }), ['a', 'c']);
  assert.deepEqual(only({ column: 'amount', is: 'more', value: '2' }, { column: 'cost', is: 'less', value: '10' }), ['a']);
  assert.deepEqual(only({ column: 'ordered', is: 'no' }), ['b']);
  assert.deepEqual(only({ column: 'who', is: 'contains', value: 'SILVA' }), ['b']);
  assert.deepEqual(only({ column: 'cost', is: 'empty' }), ['b']);
  assert.deepEqual(only({ column: 'due-date', is: 'late' }), ['b']);
  assert.deepEqual(only({ column: 'due-date', is: 'before', value: '2026-12-18' }), []);
});

test('a filter that is not finished yet, or whose column is gone, hides nothing', () => {
  const list = stock();
  assert.equal(lists.fitting(list, list.items, [{ column: 'amount', is: 'more', value: '' }], today).length, 3);
  assert.equal(lists.fitting(list, list.items, [{ column: 'gone', is: 'empty' }], today).length, 3);
});

test('a view is saved, changed and deleted by name', () => {
  let list = lists.keepView(
    stock(),
    {
      name: 'To order',
      kind: 'items',
      filters: [{ column: 'ordered', is: 'no' }],
      hidden: ['notes']
    },
    { id: 'v' }
  );
  assert.deepEqual(
    list.views.map(view => view.name),
    ['To order']
  );
  assert.throws(() => lists.keepView(list, { name: 'to ORDER' }), /already/);
  list = lists.keepView(list, { ...list.views[0], kind: 'gallery' });
  assert.equal(list.views.length, 1);
  assert.equal(list.views[0].kind, 'gallery');
  assert.deepEqual(lists.dropView(list, 'v').views, []);
});

test('colour rules colour a cell or the whole item, and the first one that fits wins', () => {
  const list = lists.setRules(stock(), [
    { column: 'amount', is: 'less', value: '1', tone: 'red', whole: true },
    { column: 'amount', is: 'less', value: '5', tone: 'amber' }
  ]);
  const tones = list.items.map(item => lists.tonesOf(list, item, today));
  assert.deepEqual(tones, [
    { item: '', cells: {} },
    { item: 'red', cells: { amount: 'amber' } },
    { item: '', cells: { amount: 'amber' } }
  ]);
  assert.throws(() => lists.setRules(list, [{ column: 'amount', is: 'less', value: '1', tone: 'plaid' }]), /colour/);
});

test('deleting a column takes it out of views, filters and colour rules', () => {
  let list = lists.keepView(
    stock(),
    {
      name: 'V',
      filters: [{ column: 'amount', is: 'empty' }],
      hidden: ['amount'],
      sort: { column: 'amount', direction: 'asc' },
      group: 'amount'
    },
    { id: 'v' }
  );
  list = lists.setRules(list, [{ column: 'amount', is: 'empty', tone: 'red' }]);
  list = lists.deleteColumn(list, 'amount');
  assert.deepEqual([list.rules, list.views[0].filters, list.views[0].hidden, list.views[0].sort, list.views[0].group], [[], [], [], null, '']);
});

test('comments and files belong to an item and survive a change to it', () => {
  let list = lists.addComment(stock(), 'a', '  Two are broken ', {
    id: 'c1',
    now: new Date('2026-12-20T00:00:00Z')
  });
  list = lists.addFiles(list, 'a', [{ id: 'f1', name: 'pots.pdf', size: 10, type: 'application/pdf' }]);
  list = lists.updateItem(list, 'a', { values: { amount: 10 } });
  assert.deepEqual(list.items[0].comments, [{ id: 'c1', text: 'Two are broken', at: '2026-12-20T00:00:00.000Z' }]);
  assert.deepEqual(lists.filesIn([list]), ['f1']);
  assert.deepEqual(ids(lists.filterItems(list, { query: 'broken' })), ['a'], 'search also looks in comments');
  list = lists.removeFile(lists.deleteComment(list, 'a', 'c1'), 'a', 'f1');
  assert.deepEqual([list.items[0].comments, list.items[0].files], [[], []]);
  assert.throws(() => lists.addComment(list, 'a', ' '), /Write a comment/);
});

test('groups use the words a person sees', () => {
  const list = stock();
  const ticks = views.groupItems(list.items, column(list, 'ordered'), lists.show);
  assert.deepEqual(
    ticks.map(group => [group.name, ids(group.items)]),
    [
      ['No', ['b']],
      ['Yes', ['a', 'c']]
    ]
  );
});

test('lists made before these columns existed still work', () => {
  const old = lists.createList({ title: 'Old' }, { id: 'o' });
  const list = lists.addColumn(lists.addItem(old, { values: { title: 'A' } }, { id: 'a' }), { name: 'Paid', type: 'yesno' }, { id: 'paid' });
  assert.deepEqual(ids(lists.fitting(list, list.items, [{ column: 'paid', is: 'no' }], today)), ['a']);
  assert.deepEqual(lists.tonesOf(list, list.items[0], today), {
    item: '',
    cells: {}
  });
});
