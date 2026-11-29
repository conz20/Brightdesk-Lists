import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const css = fs.readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');

test('the six embedded workspace navigation sidebars use the shared 192 px desktop column', () => {
  const names = ['todo', 'lists', 'forms', 'planner', 'database', 'workspace'];
  const desktop = css.slice(css.lastIndexOf('@media (min-width: 761px)'));
  for (const name of names) {
    assert.match(desktop, new RegExp('\\\\.' + name + '-app\\\\s*\\\\{[^}]*grid-template-columns:\\\\s*192px\\\\s+minmax\\\\(0,\\\\s*1fr\\\\)'));
    assert.match(desktop, new RegExp('\\\\.' + name + '-sidebar\\\\s*\\\\{[^}]*width:\\\\s*192px;\\\\s*min-width:\\\\s*192px'));
  }
});

test('narrow desktop windows stack the six embedded workspace panes', () => {
  const narrow = css.slice(css.lastIndexOf('@media (max-width: 760px)'));
  for (const name of ['todo','lists','forms','planner','database','workspace']) {
    assert.ok(narrow.includes('.' + name + '-app'), name + ' pane must stack');
    assert.ok(narrow.includes('.' + name + '-sidebar'), name + ' sidebar must become fluid');
  }
  assert.ok(narrow.includes('grid-template-columns: 1fr'));
  assert.ok(narrow.includes('width: auto; min-width: 0'));
});
