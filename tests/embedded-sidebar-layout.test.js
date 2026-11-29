import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const css = fs.readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');

test('the six embedded workspace navigation sidebars use the shared 192 px desktop column', () => {
  const desktop = css.slice(css.lastIndexOf('@media (min-width: 761px)'));
  for (const name of ['todo', 'lists', 'forms', 'planner', 'database', 'workspace']) {
    assert.ok(desktop.includes(`.${name}-app { grid-template-columns: 192px minmax(0, 1fr); }`), `${name} content grid must match its 192 px sidebar`);
    assert.ok(desktop.includes(`.${name}-sidebar { width: 192px; min-width: 192px; }`), `${name} sidebar must be 192 px`);
  }
  assert.ok(desktop.includes('.todo-sidebar h2 { display: block; }'), 'To Do navigation heading must remain visible');
});

test('narrow desktop windows stack the six embedded workspace panes', () => {
  const narrow = css.slice(css.lastIndexOf('@media (max-width: 760px)'));
  for (const name of ['todo', 'lists', 'forms', 'planner', 'database', 'workspace']) {
    assert.ok(narrow.includes('.' + name + '-app'), name + ' pane must stack');
    assert.ok(narrow.includes('.' + name + '-sidebar'), name + ' sidebar must become fluid');
  }
  assert.ok(narrow.includes('grid-template-columns: 1fr'));
  assert.ok(narrow.includes('width: auto; min-width: 0'));
});
