'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const calc = require('../src/lists-calc.js');
const lists = require('../src/lists-service.js');

const columns = [
  { id: 'title', name: 'Title', type: 'text' },
  { id: 'price', name: 'Price', type: 'currency' },
  { id: 'count', name: 'Count', type: 'number' },
  { id: 'start', name: 'Start', type: 'date' },
  { id: 'paid', name: 'Paid', type: 'yesno' }
];
const today = '2026-12-20';
const answer = (formula, values = {}, result = 'number') => calc.run({ formula, result }, values, columns, today);

test('sums follow the usual order and use the other columns', () => {
  assert.equal(answer('[Price]*[Count]', { price: 4.5, count: 12 }), 54);
  assert.equal(answer('=2+3*4^2/2-(1+1)'), 24);
  assert.equal(answer('-2^2'), 4, 'the same as in Excel');
  assert.equal(answer('10%*50'), 5);
  assert.equal(answer('0.1+0.2'), 0.3);
  assert.equal(answer('[price] + 1', { price: 1 }), 2, 'names can be typed in small letters');
});

test('choices, words and rounding work', () => {
  assert.equal(answer('IF([Count]<5,"Order more","Enough")', { count: 3 }, 'text'), 'Order more');
  assert.equal(answer('IF(AND([Count]>=5,NOT([Paid])),"a","b")', { count: 5, paid: false }, 'text'), 'a');
  assert.equal(answer('[Title]&" x "&[Count]', { title: 'Pots', count: 2 }, 'text'), 'Pots x 2');
  assert.equal(answer('"say ""hi"""', {}, 'text'), 'say "hi"');
  assert.equal(answer('ROUND(2.345,2)+MAX(1,[Count],3)', { count: 9 }), 11.35);
  assert.equal(answer('LEN(UPPER(LEFT([Title],3)))', { title: 'Spade' }), 3);
  assert.equal(answer('[Title]="POTS"', { title: 'pots' }, 'yesno'), true);
});

test('dates can be moved, compared and taken from each other', () => {
  assert.equal(answer('[Start]+30', { start: '2026-12-20' }, 'date'), '2027-01-19');
  assert.equal(answer('[Start]-TODAY()', { start: '2026-12-25' }), 5);
  assert.equal(answer('[Start]<TODAY()', { start: '2026-12-19' }, 'yesno'), true);
  assert.equal(answer('YEAR([Start])*100+MONTH([Start])', { start: '2026-12-25' }), 202612);
  assert.equal(answer('DATE(2027,1,31)', {}, 'date'), '2027-01-31');
  assert.equal(answer('DATEDIF(DATE(2024,2,29),[Start],"m")', { start: '2026-12-28' }), 33);
});

test('an empty date gives an empty answer and is never in the past', () => {
  assert.equal(answer('[Start]+30', { start: '' }, 'date'), '');
  assert.equal(answer('[Start]<TODAY()', { start: '' }, 'yesno'), false);
  assert.equal(answer('ISBLANK([Start])', { start: '' }, 'yesno'), true);
  assert.equal(answer('[Price]*[Count]', { price: '', count: '' }), 0);
});

test('a sum that cannot be done says why instead of giving a wrong answer', () => {
  assert.throws(() => answer('[Price]/[Count]', { price: 1, count: 0 }), /divide by zero/i);
  assert.throws(() => answer('[Title]*2', { title: 'Pots' }), /not a number/i);
  assert.equal(answer('IFERROR([Price]/[Count],-1)', { price: 1, count: 0 }), -1);
});

test('mistakes are found before the column is made', () => {
  for (const [formula, words] of [
    ['[Prise]*2', /no column called Prise/],
    ['1+', /not finished/i],
    ['(1+2', /bracket/i],
    ['SUMM(1)', /SUMM/],
    ['ROUND()', /ROUND/],
    ['', /write a calculation/i],
    ['1 2', /.+/],
    ['"open', /.+/],
    ['constructor(1)', /.+/]
  ])
    assert.throws(() => calc.check(formula, columns), words, formula);
});

test('the kind of answer is worked out from the calculation', () => {
  assert.equal(calc.guess('[Price]*[Count]', columns), 'currency');
  assert.equal(calc.guess('[Count]*2', columns), 'number');
  assert.equal(calc.guess('[Start]+7', columns), 'date');
  assert.equal(calc.guess('[Count]>7', columns), 'yesno');
  assert.equal(calc.guess('IF([Paid],"Yes","Not yet")', columns), 'text');
});

function orders() {
  let list = lists.createList({ title: 'Orders' }, { id: 'l' });
  list = lists.addColumn(list, { name: 'Price', type: 'currency', currency: 'EUR' }, { id: 'price' });
  list = lists.addColumn(list, { name: 'Count', type: 'number' }, { id: 'count' });
  list = lists.addColumn(
    list,
    {
      name: 'Total',
      type: 'calculated',
      formula: '[Price]*[Count]',
      currency: 'EUR'
    },
    { id: 'total' }
  );
  list = lists.addItem(list, { values: { title: 'Pots', price: 2, count: 10 } }, { id: 'a' });
  return lists.addItem(list, { values: { title: 'Bulbs', price: 5, count: 1 } }, { id: 'b' });
}
const totals = list => list.items.map(item => item.values.total);

test('a calculated column is filled in and kept up to date', () => {
  let list = orders();
  assert.deepEqual(totals(list), [20, 5]);
  list = lists.updateItem(list, 'b', { values: { count: 9, total: 1 } });
  assert.deepEqual(totals(list), [20, 45], 'what a person types there is not used');
  assert.match(lists.show(list.columns.at(-1), 45), /45/);
  assert.equal(lists.isNumber(list.columns.at(-1)), true);
  assert.deepEqual(
    lists.fitting(list, list.items, [{ column: 'total', is: 'more', value: '30' }]).map(item => item.id),
    ['b']
  );
  assert.deepEqual(
    lists.sortItems(list.items, 'total', 'desc').map(item => item.id),
    ['b', 'a']
  );
});

test('columns can be renamed, and one that a calculation needs cannot be deleted', () => {
  let list = lists.renameColumn(orders(), 'price', 'Unit price');
  assert.equal(list.columns.at(-1).formula, '[Unit price]*[Count]');
  assert.deepEqual(totals(list), [20, 5]);
  assert.throws(() => lists.deleteColumn(list, 'count'), /Total uses/);
  list = lists.deleteColumn(list, 'total');
  assert.equal(lists.deleteColumn(list, 'count').columns.length, 6);
});

test('calculations can use each other but not go round in a circle', () => {
  let list = lists.addColumn(orders(), { name: 'With tax', type: 'calculated', formula: '[Total]*1.1' }, { id: 'tax' });
  assert.equal(list.items[0].values.tax, 22);
  assert.throws(() => lists.changeFormula(list, 'total', { formula: '[With tax]+1' }), /circle/i);
  list = lists.changeFormula(list, 'total', { formula: '[Price]+[Count]' });
  assert.equal(list.items[0].values.tax, 13.2);
});

test('an item whose calculation fails stays empty and says why', () => {
  const list = lists.addColumn(orders(), { name: 'Each', type: 'calculated', formula: '[Price]/([Count]-1)' }, { id: 'each' });
  assert.equal(list.items[1].values.each, '');
  assert.match(list.items[1].problems.each, /divide by zero/i);
  assert.equal(list.items[0].problems, undefined);
  assert.equal(lists.updateItem(list, 'b', { values: { count: 3 } }).items[1].problems, undefined);
});
