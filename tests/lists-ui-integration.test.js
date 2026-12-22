'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const renderer = fs.readFileSync(path.join(root, 'src', 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'src', 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'src', 'styles.css'), 'utf8');
const catalog = require('../src/app-catalog');
const preload = fs.readFileSync(path.join(root, 'src', 'preload.js'), 'utf8');

test('Lists has its own workspace rather than the generic rich-text editor', () => {
  assert.match(html, /id="lists-wrap"/);
  assert.match(html, /id="lists-sidebar-items"/);
  assert.match(html, /id="lists-table"/);
  assert.match(renderer, /function renderListsWorkspace\(\)/);
  assert.match(renderer, /if \(isLists\) renderListsWorkspace\(\)/);
  assert.match(renderer, /lists: \{ title: 'My lists', lists: \[\] \}/);
  assert.ok(html.indexOf('src="lists-service.js"') < html.indexOf('src="app.js"'));
});

test('Lists UI is connected to the validated local data service', () => {
  for (const method of ['createList','renameList','addColumn','addItem','updateItem','deleteItem','filterItems']) {
    assert.ok(renderer.includes('BrightdeskListsService.' + method), method + ' is wired');
  }
  const look = fs.readFileSync(path.join(root, 'src', 'lists-look.js'), 'utf8');
  assert.match(look, /service\.sortItems\(/);
  assert.match(renderer, /BrightdeskListsLook\.items\(list/);
  assert.match(renderer, /function saveLists\(\) \{ invalidateNativeListSearch\(\); persist\(\)/);
  assert.match(renderer, /function addBrightdeskListColumn/);
  assert.match(renderer, /function saveListRecord/);
});

test('Large offline Lists searches use Rust when available and preserve JavaScript fallback', () => {
  assert.ok(renderer.includes('window.brightdesk.getNativeEngineInfo()'));
  assert.ok(preload.includes("native:search-text-matches-packed"));
  assert.ok(renderer.includes('window.brightdesk.searchTextMatchesPacked(query.trim(),packedCandidates)'));
  assert.ok(renderer.includes('totalBytes<5*1024*1024'));
  assert.ok(renderer.includes('candidateTexts.join(separator)'));
  assert.ok(renderer.includes('nativeListSearchCache'));
  assert.ok(renderer.includes('nativeListSearchPending'));
  assert.ok(renderer.includes('invalidateNativeListSearch(); selectedListId = list.id; renderListsWorkspace();'));
  assert.ok(renderer.includes('searchFields(list,item)'));
  assert.ok(renderer.includes('window.BrightdeskListsService.filterItems('));
  assert.ok(renderer.includes('list.items.length<100'));
  assert.ok(preload.includes('native:search-text-matches-packed'));
  assert.ok(renderer.includes('Array.from(value).some(character=>character.charCodeAt(0)>127)'));
  assert.ok(renderer.includes('Searching locally…'));
});

test('Lists has accessible names and responsive table layout', () => {
  assert.match(html, /aria-label="New list name"/);
  assert.match(html, /aria-label="Search this list"/);
  assert.match(html, /id="lists-status" role="status"/);
  assert.match(css, /\.lists-app\{/);
  assert.match(css, /@media\(max-width:760px\)\{\.lists-app/);
});

test('Lists is registered under the approved Brightdesk app name', () => {
  const item = catalog.find(entry => entry.id === 'lists');
  assert.ok(item);
  assert.equal(item.name, 'Brightdesk Lists');
  assert.equal(item.microsoftReference, 'Lists');
});
