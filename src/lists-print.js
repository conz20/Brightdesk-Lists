// What Brightdesk Lists can print: the items on show, the ticked items, everything, or the details of each item.
((root, factory) => {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BrightdeskListsPrint = api;
})(typeof window === 'undefined' ? globalThis : window, () => {
  'use strict';

  // A date such as 2026-12-24 stays on one line in a narrow column.
  const MOST_UPRIGHT = 6;
  const whole = value => (typeof value === 'string' ? value.replace(/^(\d{4})-(\d\d)-(\d\d)$/, '$1\u2011$2\u2011$3') : value);

  // `columnsOf(list)` are the columns on show, `shownItems(list)` the items on show, `chosen()` the ids of the ticked items.
  function create({ make, printTable, current, columnsOf, shownItems, chosen, textOf, totalsRow }) {
    let scope = null;
    const ticked = () => (current() ? chosen() : []);

    function scopes() {
      if (!current()) return [];
      const isWide = columns => columns.length > MOST_UPRIGHT;
      const landscape = isWide(columnsOf(current()));
      return [
        { id: 'shown', caption: 'Print what is on show', landscape },
        ...(ticked().length ? [{ id: 'chosen', caption: 'Print chosen items', drawing: 'onePage', landscape }] : []),
        { id: 'all', caption: 'Print everything', note: 'Also what is hidden or finished', landscape: isWide(current().columns) },
        { id: 'details', caption: 'Print details', note: 'One after another, with every field', landscape: false }
      ];
    }

    function details(list, items) {
      const [title] = list.columns;
      return items.flatMap(item => [
        make('h2', { text: textOf(title, item) || 'Untitled' }),
        printTable(
          ['Column', 'Value'],
          list.columns.slice(1).map(column => [column.name, textOf(column, item)])
        )
      ]);
    }

    function printed() {
      const list = current();
      if (!list) return [make('h1', { text: 'Lists' })];
      const ids = new Set(ticked());
      const onShow = shownItems(list);
      const some = onShow.filter(item => ids.has(item.id));
      const head = [make('h1', { text: list.title }), make('p', { text: list.description || '' })];
      if (scope === 'details') return [...head, ...details(list, some.length ? some : onShow)];
      const items = scope === 'all' ? list.items : scope === 'chosen' && some.length ? some : onShow;
      const columns = scope === 'all' ? list.columns : columnsOf(list);
      const rows = items.map(item => columns.map(column => whole(textOf(column, item))));
      const totals = totalsRow(columns, items);
      return [
        ...head,
        printTable(
          columns.map(column => column.name),
          totals ? [...rows, totals] : rows
        )
      ];
    }

    return Object.freeze({ scopes, choose: id => (scope = id), printed });
  }

  return Object.freeze({ create });
});
