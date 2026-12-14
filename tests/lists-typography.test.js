'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const service = require('../src/lists-service');
const {
  FONT_FAMILIES,
  normalizeFontFamily,
  fontFamilyLabel,
  fontFamilyStack,
  setListFontFamily,
  getListFontFamily
} = require('../src/lists-typography');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');

test('allows eight bundled font families and five Aptos system-only families', () => {
  for (const family of [
    'Inter', 'Roboto', 'Open Sans', 'IBM Plex Sans', 'Playfair Display',
    'Archivo', 'Geist Mono', 'Carter One', 'Aptos', 'Aptos Display',
    'Aptos Mono', 'Aptos Narrow', 'Aptos Serif'
  ]) {
    assert.equal(normalizeFontFamily(family), family);
    assert.ok(FONT_FAMILIES.includes(family));
  }
});

test('rejects unsafe and unapproved CSS font-family values', () => {
  for (const value of ['Unknown Font', 'url(javascript:alert(1))', 'Inter; background:url(x)', '', null, 42]) {
    assert.equal(normalizeFontFamily(value), null);
  }
});

test('labels proprietary Aptos families as local-system-only choices', () => {
  for (const family of ['Aptos', 'Aptos Display', 'Aptos Mono', 'Aptos Narrow', 'Aptos Serif']) {
    assert.equal(fontFamilyLabel(family), family + ' (local system only)');
  }
  assert.equal(fontFamilyLabel('Inter'), 'Inter');
  assert.equal(fontFamilyLabel('Unknown Font'), '');
});

test('builds a local font stack with Inter fallback', () => {
  assert.equal(fontFamilyStack('Roboto'), '"Roboto", "Inter", system-ui, sans-serif');
  assert.equal(fontFamilyStack('Aptos Display'), '"Aptos Display", "Inter", system-ui, sans-serif');
  assert.equal(fontFamilyStack('bad value'), '"Inter", system-ui, sans-serif');
});

test('saves a list-wide font preference without changing columns or records', () => {
  let list = service.createList({ title: 'Project tracker', description: 'Tasks and decisions' }, { now: '2026-12-14T00:00:00.000Z', id: 'list-1' });
  list = service.addItem(list, { values: { title: 'Prepare release' } }, { now: '2026-12-14T00:01:00.000Z', id: 'item-1' });
  const updated = setListFontFamily(list, 'IBM Plex Sans');
  assert.equal(updated.fontFamily, 'IBM Plex Sans');
  assert.deepEqual(updated.columns, list.columns);
  assert.deepEqual(updated.items, list.items);
  assert.equal(list.fontFamily, undefined);
  assert.equal(getListFontFamily(updated), 'IBM Plex Sans');
});

test('list font preference survives existing service operations and local JSON persistence', () => {
  let list = service.createList({ title: 'Stock' }, { now: '2026-12-14T00:00:00.000Z', id: 'list-2' });
  list = setListFontFamily(list, 'Playfair Display');
  list = service.renameList(list, 'Inventory', { now: '2026-12-14T00:01:00.000Z' });
  const restored = JSON.parse(JSON.stringify(list));
  assert.equal(restored.fontFamily, 'Playfair Display');
  assert.equal(restored.title, 'Inventory');
});

test('normalizes unsafe imported list font values before applying display styles', () => {
  assert.equal(getListFontFamily({ fontFamily: 'Carter One' }), 'Carter One');
  assert.equal(getListFontFamily({ fontFamily: 'url(javascript:alert(1))' }), null);
  assert.equal(getListFontFamily({}), null);
});

test('Lists loads typography support and applies the selected family to list content', () => {
  const html = read('src/index.html');
  const app = read('src/app.js');
  const css = read('src/styles.css');
  assert.ok(html.indexOf('lists-typography.js') >= 0);
  assert.ok(html.indexOf('lists-typography.js') < html.indexOf('app.js'));
  assert.ok(html.includes('id="lists-font-family"'));
  assert.ok(app.includes('listsTypography.setListFontFamily('));
  assert.ok(app.includes('listsTypography.fontFamilyStack('));
  assert.ok(app.includes("main.style.fontFamily"));
  assert.match(css, /\.lists-font-setting/);
});

test('Lists README explains the saved list typography preference and Aptos boundary', () => {
  const readme = read('README.md');
  assert.match(readme, /choose a font family for each list/i);
  assert.match(readme, /Aptos is local-system only/i);
});
