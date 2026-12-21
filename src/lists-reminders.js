// Reminders for dates in a list. A rule says which date column, how many days before, and at what time.
((root, factory) => {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BrightdeskListsReminders = api;
})(typeof window === 'undefined' ? globalThis : window, () => {
  'use strict';

  const DAY = 86400000;
  // A date that passed longer ago than this is left alone.
  const LATE = 7;
  const FINISHED = new Set(['done', 'complete', 'completed', 'closed', 'finished', 'fixed', 'paid', 'returned', 'cancelled', 'retired', 'published']);
  const STORE = 'brightdesk-lists-reminded';

  const days = date => Date.parse(`${date}T00:00:00Z`) / DAY;
  const isFinished = (list, item) =>
    list.columns.some(column => {
      const value = item.values[column.id];
      if (column.type === 'yesno') return value === true && FINISHED.has(column.name.toLowerCase());
      return column.type === 'choice' && FINISHED.has(String(value).toLowerCase());
    });

  function due(lists, now, shown) {
    const [today, time] = now.split('T');
    return lists.flatMap(list =>
      (list.reminders || []).flatMap(rule => {
        const column = list.columns.find(item => item.id === rule.column);
        if (!column) return [];
        return list.items.flatMap(item => {
          const date = item.values[rule.column];
          if (!date || isFinished(list, item) || (item.example && item.updatedAt === item.createdAt)) return [];
          const left = days(date) - days(today);
          if (left < -LATE || left > rule.before || (left === rule.before && time < rule.time)) return [];
          const key = [list.id, item.id, rule.column, rule.before, date].join('|');
          return shown.has(key) ? [] : [{ key, list, item, column, date }];
        });
      })
    );
  }

  function when(date, today) {
    const left = days(date) - days(today);
    if (left === 0) return 'is today';
    if (left === 1) return 'is tomorrow';
    if (left === -1) return 'was yesterday';
    return left > 0 ? `is in ${left} days` : `was ${-left} days ago`;
  }
  // Up to three items of a list get a note of their own. More than that become one note.
  function notes(found, today) {
    const byList = new Map();
    for (const entry of found) byList.set(entry.list.id, [...(byList.get(entry.list.id) || []), entry]);
    return [...byList.values()].flatMap(entries =>
      entries.length > 3
        ? [
            {
              list: entries[0].list.id,
              item: '',
              title: entries[0].list.title,
              body: `${entries.length} items have a date coming up or passed.`
            }
          ]
        : entries.map(({ list, item, column, date }) => ({
            list: list.id,
            item: item.id,
            title: String(item.values[list.columns[0].id] || 'Untitled'),
            body: `${column.name} ${when(date, today)}. ${list.title}`
          }))
    );
  }

  const stamp = date => `${date.toLocaleDateString('en-CA')}T${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  function readShown() {
    try {
      const kept = JSON.parse(localStorage.getItem(STORE) || '[]');
      return Array.isArray(kept) ? kept : [];
    } catch {
      return [];
    }
  }
  // Looks at the lists now and then twice a minute, as long as the window is open.
  function begin({ lists, show }) {
    function look() {
      const now = stamp(new Date());
      const today = now.slice(0, 10);
      const kept = readShown();
      const found = due(lists(), now, new Set(kept));
      if (!found.length) return;
      const recent = kept.filter(key => days(today) - days(key.slice(-10)) <= LATE);
      localStorage.setItem(STORE, JSON.stringify([...recent, ...found.map(entry => entry.key)]));
      // Two rules for the same date give one message.
      const dates = new Set();
      const once = found.filter(({ list, item, column }) => {
        const key = [list.id, item.id, column.id].join('|');
        return !dates.has(key) && dates.add(key);
      });
      notes(once, today).forEach(show);
    }
    look();
    setInterval(look, 30000);
    return look;
  }

  return Object.freeze({ due, notes, begin });
});
