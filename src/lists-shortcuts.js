// The keyboard shortcuts of Brightdesk Lists. They follow the keys people already know from similar programs.
((root, factory) => {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    root.BrightdeskListsShortcuts = api;
    root.BrightdeskShortcuts.begin({
      name: 'Brightdesk Lists',
      groups: api.groups,
      window: { work: '#lists-wrap', say: words => root.BrightdeskFrame.showMessage(words) }
    });
  }
})(typeof window === 'undefined' ? globalThis : window, () => {
  'use strict';

  const inGrid = event => event.target.matches?.('.lists-cell') === true;
  const inText = event => inGrid(event) && event.target.type === 'text';
  const fields = () =>
    [...document.querySelectorAll('#lists-table tbody tr')].map(row => [...row.querySelectorAll('.lists-cell')]).filter(cells => cells.length);
  function place() {
    const rows = fields();
    const row = rows.findIndex(cells => cells.includes(document.activeElement));
    return [row, rows[row]?.indexOf(document.activeElement)];
  }
  function move(step) {
    const [row, col] = place();
    document.activeElement.blur();
    const rows = fields();
    const field = rows[Math.min(rows.length - 1, Math.max(0, row + step))]?.[col];
    field?.focus();
    field?.select?.();
  }
  function above() {
    const [row, col] = place();
    if (row < 1) return;
    const field = document.activeElement;
    field.value = fields()[row - 1][col].value;
    field.dispatchEvent(new Event('change', { bubbles: true }));
    fields()[row]?.[col]?.focus();
  }

  const groups = [
    {
      name: 'Items',
      entries: [
        { keys: 'Mod+N', does: 'Add new item', press: 'Add new item' },
        { keys: 'Mod+E', does: 'Edit in grid view or stop', press: ['Edit in grid view', 'Exit grid view'] },
        { keys: 'Mod+F', does: 'Search this list', run: () => document.querySelector('.bd-search').focus() },
        { keys: 'Mod+Shift+M', does: 'Change the chosen items', run: () => BrightdeskProductWindow.items().changeChosen() },
        { keys: 'Mod+Delete', does: 'Delete the chosen items', run: () => BrightdeskProductWindow.items().deleteChosen() },
        { keys: 'Mod+Shift+F', does: 'New folder', run: () => void BrightdeskProductWindow.items().newFolder() },
        { keys: 'Mod+Shift+B', does: 'Recycle bin', run: () => BrightdeskProductWindow.items().toggleBin() }
      ]
    },
    {
      name: 'Grid view',
      entries: [
        { keys: 'ArrowDown', does: 'Next item', run: () => move(1, 0), when: inText },
        { keys: 'ArrowUp', does: 'Previous item', run: () => move(-1, 0), when: inText },
        { keys: 'Enter', does: 'Keep this and go down', run: () => move(1, 0), when: inGrid },
        { keys: 'Mod+D', does: 'Copy from the item above', run: above, when: inGrid },
        { keys: 'Mod+Home', does: 'First item', run: () => move(-Infinity, 0), when: inGrid },
        { keys: 'Mod+End', does: 'Last item', run: () => move(Infinity, 0), when: inGrid }
      ]
    },
    {
      name: 'Lists',
      entries: [
        { keys: 'Mod+Shift+N', does: 'New list', press: 'New list' },
        { keys: 'Mod+Shift+O', does: 'New list from a CSV or Excel file', press: 'Import' },
        { keys: 'Mod+Shift+C', does: 'Add column', press: 'Add column' },
        { keys: 'F2', does: 'Rename this list', press: 'Rename' },
        { keys: 'Mod+Shift+L', does: 'Filter and columns', press: 'Filter' },
        { keys: 'Mod+Shift+K', does: 'Colour rules', press: 'Colour rules' },
        { keys: 'Mod+Shift+R', does: 'Reminders', press: 'Reminders' },
        { keys: 'Mod+Shift+X', does: 'Export', press: 'Export' },
        { keys: 'Mod+Shift+E', does: 'Email as text', run: () => void BrightdeskFrame.email(false) }
      ]
    }
  ];
  return Object.freeze({ groups });
});
