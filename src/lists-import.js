// Makes a list out of the rows of a CSV or Excel file.
((root, factory) => {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BrightdeskListsImport = api;
})(typeof window === 'undefined' ? globalThis : window, () => {
  'use strict';

  const MOST_CHOICES = 12;
  const UNTITLED = 'Untitled';
  const PEOPLE = /^(assigned( to)?|assignee|owner|person|responsible|who)$/i;
  const wordsOf = value => String(value ?? '').trim();
  const KINDS = { checkbox: 'yesno', email: 'text', url: 'text' };

  // A few words that come back again and again are choices.
  function choicesOf(values) {
    const filled = values.map(wordsOf).filter(Boolean);
    const found = [...new Set(filled)];
    return filled.length >= 5 && found.length <= MOST_CHOICES && found.length <= filled.length / 2 && found.every(word => word.length <= 40) ? found : null;
  }

  function plan(reader, rows, options) {
    const { columns, records } = reader.plan(rows, options);
    const planned = columns.map((column, at) => {
      const values = records.map(record => record[at]);
      const type = KINDS[column.type] || column.type;
      if (column.type !== 'text') return { ...column, type };
      if (PEOPLE.test(column.name)) return { ...column, type: 'person' };
      return { ...column, type: choicesOf(values) ? 'choice' : 'text' };
    });
    // The first column of words names the items, but a short code such as 007 does not when there are other words.
    const isCode = at => records.every(record => /^[\d\s./-]*$/.test(wordsOf(record[at])));
    const ofWords = planned.flatMap((column, at) => (['text', 'person', 'choice'].includes(column.type) ? [at] : []));
    const title = ofWords.find(at => planned[at].type === 'text' && !isCode(at)) ?? ofWords[0] ?? 0;
    planned[title] = { ...planned[title], type: 'title' };
    return { columns: planned, records };
  }

  function choose(column, records, at) {
    const options = [...new Set(records.map(record => wordsOf(record[at])).filter(Boolean))];
    if (options.length > 30) throw new Error(`${column.name} has more than 30 different choices. Choose Text for it instead.`);
    // A column without any words still needs one choice.
    return options.length ? options : ['None'];
  }

  function toList(service, reader, { name, columns, records, currency }) {
    const title = columns.findIndex(column => column.type === 'title');
    if (title < 0) throw new Error('Choose which column holds the name of each item.');
    const used = columns.flatMap((column, at) => (column.type && at !== title ? [{ ...column, at, id: `c${at + 1}` }] : []));
    const list = service.buildList({
      title: name,
      columns: [
        { name: columns[title].name },
        ...used.map(column => ({
          id: column.id,
          name: column.name,
          type: column.type,
          currency,
          options: column.type === 'choice' ? choose(column, records, column.at) : undefined
        }))
      ]
    });
    const turn = {
      yesno: 'checkbox',
      number: 'number',
      currency: 'currency',
      date: 'date'
    };
    return service.addItems(
      list,
      records.map(record => {
        const values = { title: wordsOf(record[title]) || UNTITLED };
        for (const column of used) {
          const value = reader.convert(record[column.at], {
            type: turn[column.type] || 'text',
            order: column.order
          });
          values[column.id] = value ?? (column.type === 'yesno' ? false : '');
        }
        return { values };
      })
    );
  }

  return Object.freeze({ plan, toList });
});
