'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const service = require('../src/lists-service.js');

const at = minute => ({
  now: `2026-12-20T10:${String(minute).padStart(2, '0')}:00.000Z`
});
function stock() {
  let list = service.buildList(
    {
      title: 'Stock',
      columns: [
        { name: 'Thing' },
        { id: 'count', name: 'Count', type: 'number' },
        { id: 'price', name: 'Price', type: 'currency', currency: 'AUD' },
        {
          id: 'kind',
          name: 'Kind',
          type: 'choice',
          options: ['Tool', 'Plant']
        },
        { id: 'bought', name: 'Bought', type: 'date' },
        { id: 'sold', name: 'Sold', type: 'yesno' }
      ]
    },
    at(0)
  );
  const rows = [
    ['a', 'Rake', 4, 20, 'Tool', '2026-11-02', true],
    ['b', 'Rose', 10, 8.5, 'Plant', '2026-12-01', false],
    ['c', 'Spade', 1, 35, 'Tool', '', true]
  ];
  for (const [id, title, count, price, kind, bought, sold] of rows)
    list = service.addItem(list, { values: { title, count, price, kind, bought, sold } }, { id, ...at(1) });
  return list;
}
const item = (list, id) => list.items.find(one => one.id === id);
const names = list => list.items.map(one => one.values.title);

/* ---------- many items at once ---------- */
test('many items are changed together, or none of them', () => {
  const list = stock();
  const next = service.updateItems(list, ['a', 'c'], { count: '7', sold: false }, at(2));
  assert.deepEqual(
    next.items.map(one => one.values.count),
    [7, 10, 7]
  );
  assert.equal(item(next, 'a').values.price, 20);
  assert.throws(() => service.updateItems(list, ['a', 'b'], { count: 'many' }, at(2)), /Rake.*number/);
  assert.deepEqual(
    list.items.map(one => one.values.count),
    [4, 10, 1]
  );
});

/* ---------- recycle bin ---------- */
test('deleted items wait in the recycle bin and come back as they were', () => {
  const list = service.deleteItems(stock(), ['a', 'b'], at(3));
  assert.deepEqual(names(list), ['Spade']);
  assert.deepEqual(
    list.bin.map(entry => entry.item.values.title),
    ['Rake', 'Rose']
  );
  const back = service.restoreItems(list, ['b'], at(4));
  assert.deepEqual(names(back), ['Spade', 'Rose']);
  assert.equal(item(back, 'b').values.price, 8.5);
  assert.equal(service.clearBin(back, ['a'], at(5)).bin.length, 0);
  assert.equal(service.clearBin(list, null, at(5)).bin.length, 0);
  assert.equal(service.deleteItem(stock(), 'a', at(3)).bin.length, 1);
});

test('the recycle bin lets go after 30 days, and not before', () => {
  const { bin } = service.deleteItem(stock(), 'a', {
    now: '2026-12-01T10:00:00.000Z'
  });
  assert.equal(service.stillKept(bin, new Date('2026-12-31T09:00:00.000Z')).length, 1);
  assert.equal(service.stillKept(bin, new Date('2026-12-31T11:00:00.000Z')).length, 0);
});

test('pictures and files of deleted and earlier items are still counted as used', () => {
  let list = service.addColumn(stock(), { name: 'Photo', type: 'picture' }, { id: 'photo', ...at(1) });
  const photo = id => ({ id, name: `${id}.png`, size: 1, type: 'image/png' });
  list = service.updateItem(list, 'a', { values: { photo: photo('old') } }, at(2));
  list = service.updateItem(list, 'a', { values: { photo: photo('new') } }, at(3));
  list = service.addFiles(list, 'b', [{ id: 'file', name: 'x' }], at(3));
  list = service.deleteItem(list, 'b', at(4));
  assert.deepEqual(service.filesIn([list]).sort(), ['file', 'new', 'old']);
});

/* ---------- history ---------- */
test('every change of an item is kept, and an earlier version can come back', () => {
  let list = service.updateItem(stock(), 'a', { values: { count: 5 } }, at(2));
  list = service.updateItem(list, 'a', { values: { count: 5 } }, at(3));
  list = service.updateItem(list, 'a', { values: { count: 6, title: 'Big rake' } }, at(4));
  assert.deepEqual(
    item(list, 'a').history.map(entry => entry.was),
    [{ count: 4 }, { title: 'Rake', count: 5 }]
  );
  const back = service.restoreVersion(list, 'a', 0, at(5));
  assert.deepEqual([item(back, 'a').values.title, item(back, 'a').values.count], ['Rake', 4]);
  assert.equal(item(back, 'a').history.length, 3);
  for (let turn = 0; turn < 40; turn += 1) list = service.updateItem(list, 'a', { values: { count: turn } }, at(6));
  assert.equal(item(list, 'a').history.length, 25);
});

test('an earlier version leaves out a column that is gone', () => {
  let list = service.updateItem(stock(), 'a', { values: { count: 5, price: 1 } }, at(2));
  list = service.deleteColumn(list, 'count', at(3));
  const back = service.restoreVersion(list, 'a', 0, at(4));
  assert.equal(item(back, 'a').values.price, 20);
  assert.equal(Object.hasOwn(item(back, 'a').values, 'count'), false);
});

/* ---------- folders ---------- */
test('items live in folders, and deleting a folder never deletes what is in it', () => {
  let list = service.addFolder(stock(), 'Garden', '', { id: 'g', ...at(2) });
  list = service.addFolder(list, 'Shed', 'g', { id: 's', ...at(2) });
  assert.throws(() => service.addFolder(list, 'garden', '', at(2)), /already/);
  assert.equal(service.addFolder(list, 'Garden', 'g', at(2)).folders.length, 3);
  list = service.moveItems(list, ['a', 'c'], 's', at(3));
  assert.deepEqual(
    service.inFolder(list, list.items, 's').map(one => one.id),
    ['a', 'c']
  );
  assert.deepEqual(
    service.inFolder(list, list.items, '').map(one => one.id),
    ['b']
  );
  assert.deepEqual(
    service.folderPath(list, 's').map(folder => folder.name),
    ['Garden', 'Shed']
  );
  assert.equal(service.countIn(list, 'g'), 2);
  const without = service.deleteFolder(list, 's', at(4));
  assert.deepEqual(
    service.inFolder(without, without.items, 'g').map(one => one.id),
    ['a', 'c']
  );
  assert.deepEqual(
    service.inFolder(
      service.deleteFolder(without, 'g', at(5)),
      without.items.map(one => ({ ...one, folder: 'gone' })),
      ''
    ).length,
    3
  );
  assert.equal(service.renameFolder(list, 'g', 'Yard', at(4)).folders[0].name, 'Yard');
  assert.equal(item(service.addItem(list, { values: { title: 'Hoe' } }, { id: 'h', folder: 'g', ...at(5) }), 'h').folder, 'g');
  assert.throws(() => service.moveItems(list, ['a'], 'nowhere', at(5)), /folder/);
});

/* ---------- lookup columns ---------- */
test('a lookup column points at an item of another list and follows its name', () => {
  const people = service.addItem(
    service.buildList(
      {
        title: 'People',
        columns: [{ name: 'Name' }, { id: 'phone', name: 'Phone' }]
      },
      { id: 'p', ...at(0) }
    ),
    { values: { title: 'Ann', phone: '123' } },
    { id: 'ann', ...at(1) }
  );
  let list = service.addColumn(stock(), { name: 'Owner', type: 'lookup', from: { list: 'p', column: 'title' } }, { id: 'owner', ...at(1) });
  assert.throws(() => service.addColumn(stock(), { name: 'Owner', type: 'lookup' }), /list/);
  list = service.updateItem(list, 'a', { values: { owner: { id: 'ann', name: 'Ann' } } }, at(2));
  const owner = list.columns.at(-1);
  assert.equal(service.show(owner, item(list, 'a').values.owner), 'Ann');
  const renamed = service.updateItem(people, 'ann', { values: { title: 'Anna' } }, at(3));
  assert.equal(service.refreshLookups([renamed, list]), true);
  assert.equal(item(list, 'a').values.owner.name, 'Anna');
  assert.equal(service.refreshLookups([renamed, list]), false);
  assert.equal(service.refreshLookups([service.deleteItem(renamed, 'ann', at(4)), list]), false);
  assert.equal(item(list, 'a').values.owner.name, 'Anna');
  assert.equal(service.filterItems(list, { query: 'anna' }).length, 1);
  assert.equal(service.fitting(list, list.items, [{ column: 'owner', is: 'is', value: 'anna' }]).length, 1);
  assert.equal(service.sortItems(list.items, 'owner')[0].id, 'a');
});

/* ---------- columns that only show when needed ---------- */
test('a column can wait until another one has a certain value', () => {
  let list = service.addColumn(stock(), { name: 'Buyer', type: 'text', required: true }, { id: 'buyer', ...at(1) });
  list = service.setWhen(list, 'buyer', { column: 'sold', is: 'yes', value: '' }, at(2));
  const buyer = list.columns.at(-1);
  assert.equal(service.isWanted(list, buyer, { sold: true }), true);
  assert.equal(service.isWanted(list, buyer, { sold: false }), false);
  assert.doesNotThrow(() => service.addItem(list, { values: { title: 'Pot', sold: false, buyer: '' } }, at(3)));
  assert.throws(() => service.addItem(list, { values: { title: 'Pot', sold: true, buyer: '' } }, at(3)), /Buyer is required/);
  assert.throws(() => service.setWhen(list, 'title', { column: 'sold', is: 'yes' }), /always/);
  assert.throws(() => service.setWhen(list, 'buyer', { column: 'buyer', is: 'filled' }), /itself/);
  assert.equal(service.setWhen(list, 'buyer', null, at(3)).columns.at(-1).when, undefined);
  assert.equal(service.deleteColumn(list, 'sold', at(3)).columns.at(-1).when, undefined);
});

/* ---------- checks ---------- */
test('a check refuses what does not fit and says why', () => {
  let list = service.setCheck(stock(), 'price', { formula: '[Price]>=[Count]', message: 'Too cheap.' }, at(2));
  assert.throws(() => service.updateItem(list, 'a', { values: { price: 1 } }, at(3)), /^Error: Too cheap\.$/);
  assert.doesNotThrow(() => service.updateItem(list, 'a', { values: { price: 5 } }, at(3)));
  assert.doesNotThrow(() => service.updateItem(list, 'a', { values: { price: '' } }, at(3)));
  assert.throws(() => service.setCheck(list, 'price', { formula: '[Nothing]>1' }), /Nothing/i);
  list = service.renameColumn(list, 'count', 'Number left', at(4));
  assert.equal(list.columns.find(column => column.id === 'price').check.formula, '[Price]>=[Number left]');
  assert.throws(() => service.deleteColumn(list, 'count', at(5)), /Price/);
  assert.equal(service.setCheck(list, 'price', null, at(5)).columns.find(column => column.id === 'price').check, undefined);
});

/* ---------- totals ---------- */
test('totals count what is on show', () => {
  let list = service.setTotal(stock(), 'count', 'sum', at(2));
  const column = id => list.columns.find(one => one.id === id);
  const total = (id, kind) => service.totalOf({ ...column(id), total: kind }, list.items);
  assert.equal(service.totalOf(column('count'), list.items), 15);
  assert.equal(total('count', 'average'), 5);
  assert.equal(total('price', 'most'), 35);
  assert.equal(total('bought', 'least'), '2026-11-02');
  assert.equal(total('bought', 'count'), 2);
  assert.equal(total('sold', 'yes'), 2);
  assert.equal(service.totalOf(column('count'), []), 0);
  assert.equal(total('price', 'average'), 63.5 / 3);
  assert.equal(service.totalOf({ ...column('price'), total: 'average' }, []), '');
  assert.throws(() => service.setTotal(list, 'kind', 'sum'), /total/);
  list = service.setTotal(list, 'count', '', at(3));
  assert.equal(column('count').total, undefined);
});

test('a copy of a list starts without folders and without a recycle bin', () => {
  let list = service.deleteItem(stock(), 'a', at(2));
  list = service.addFolder(list, 'Garden', '', at(2));
  const copy = service.copyList(list, 'Copy', at(3));
  assert.deepEqual([copy.items.length, copy.bin, copy.folders], [0, undefined, undefined]);
});
