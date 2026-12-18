'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const views = require('../src/lists-views.js');

const status = {
  id: 'status',
  name: 'Status',
  type: 'choice',
  options: ['Not started', 'Done']
};
const items = [
  { id: '1', values: { title: 'Flyers', status: 'Done', due: '2026-12-18' } },
  { id: '2', values: { title: 'Coffee', status: 'Not started', due: '' } },
  { id: '3', values: { title: 'Signs', status: 'Done', due: '2026-12-18' } },
  { id: '4', values: { title: 'Other', status: '' } }
];

test('a month is laid out in whole weeks from Monday', () => {
  const weeks = views.monthWeeks(2026, 11);
  assert.equal(weeks.length, 5);
  assert.deepEqual(weeks[0][0], { date: '2026-11-30', inMonth: false });
  assert.equal(weeks[4][6].date, '2027-01-03');
});

test('the calendar puts items on their day', () => {
  const days = views.itemsByDay(items, 'due');
  assert.deepEqual(
    days.get('2026-12-18').map(item => item.id),
    ['1', '3']
  );
  assert.equal(days.size, 1);
});

test('items are grouped in the order of the choices, with empty ones last', () => {
  assert.deepEqual(
    views.groupItems(items, status).map(group => [group.name, group.items.map(item => item.id)]),
    [
      ['Not started', ['2']],
      ['Done', ['1', '3']],
      ['(Empty)', ['4']]
    ]
  );
});

test('groups with nothing in them are left out', () => {
  assert.deepEqual(
    views.groupItems([items[0]], status).map(group => group.name),
    ['Done']
  );
});
