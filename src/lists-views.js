// Calendar, gallery and grouping for a list. The sorting out is kept apart from the drawing so it can be checked by itself.
((root, factory) => {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BrightdeskListsViews = api;
})(typeof window === 'undefined' ? globalThis : window, () => {
  'use strict';

  const monthTitle = typeof require === 'function' ? require('./month-title.js') : globalThis.BrightdeskMonthTitle;

  const EMPTY = '(Empty)';
  const STYLES = `
@media screen {
html.bd-lists .lists-heading { display: inline-flex; align-items: center; gap: 6px; height: 30px; min-height: 0; margin: 0 -8px; padding: 0 8px; color: inherit; background: none; border: 0; border-radius: 4px; box-shadow: none; font: inherit; cursor: pointer; }
html.bd-lists .lists-heading::after { content: ""; width: 5px; height: 5px; margin-top: -3px; border: solid var(--bd-quiet); border-width: 0 1.5px 1.5px 0; transform: rotate(45deg); }
html.bd-lists .lists-heading:hover { background: var(--bd-hover); }
html.bd-lists .lists-table tbody .lists-group { position: static; height: 36px; background: var(--bd-bar); font-size: 13px; }
html.bd-lists .lists-table .lists-cell { box-sizing: border-box; width: 100%; min-width: 90px; height: 32px; margin: 0; padding: 0 8px; color: var(--bd-ink2); background: var(--bd-field); border: 1px solid var(--bd-rule); border-radius: 3px; box-shadow: none; font: inherit; }
html.bd-lists .lists-table .lists-cell:focus { border-color: var(--bd-accent2); outline: 1px solid var(--bd-accent2); }
html.bd-lists .lists-gallery { display: grid; flex: 1; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); align-content: start; gap: 14px; min-height: 0; padding: 2px 2px 16px; overflow: auto; }
html.bd-lists .lists-tile { display: flex; flex-direction: column; min-width: 0; margin: 0; padding: 0; overflow: hidden; color: var(--bd-ink2); background: var(--bd-field); border: 1px solid var(--bd-rule); border-radius: 7px; box-shadow: 0 1px 3px rgba(0, 0, 0, .12); font: inherit; font-size: 13px; text-align: left; cursor: pointer; }
html.bd-lists .lists-tile:hover { border-color: var(--bd-accent2); }
html.bd-lists .lists-tile > i { display: grid; place-items: center; height: 74px; color: #fff; background: var(--tile); font-size: 30px; font-style: normal; font-weight: 600; }
html.bd-lists .lists-tile > div { display: grid; gap: 8px; padding: 12px 14px 14px; }
html.bd-lists .lists-tile b { font-size: 14.5px; font-weight: 600; overflow-wrap: anywhere; }
html.bd-lists .lists-tile small { display: grid; gap: 2px; justify-items: start; color: var(--bd-quiet); font-size: 12px; }
html.bd-lists .lists-tile small span { color: var(--bd-ink2); font-size: 13px; overflow-wrap: anywhere; }
html.bd-lists .lists-calendar { display: flex; flex: 1; flex-direction: column; min-height: 0; padding-bottom: 14px; }
html.bd-lists .lists-month-bar { display: flex; align-items: center; gap: 6px; margin: 0 0 8px; }
html.bd-lists .lists-month-bar h3 { margin: 0 0 0 8px; color: var(--bd-ink2); font-size: 16px; font-weight: 600; }
html.bd-lists .lists-month-bar button { min-width: 30px; height: 30px; padding: 0 10px; color: var(--bd-ink2); background: var(--bd-field); border: 1px solid var(--bd-rule); border-radius: 4px; font: inherit; font-size: 13px; cursor: pointer; }
html.bd-lists .lists-month-bar button:hover { background: var(--bd-hover); }
html.bd-lists .lists-month-names, html.bd-lists .lists-month-days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); }
html.bd-lists .lists-month-names span { padding: 5px 8px; color: var(--bd-quiet); font-size: 12.5px; }
html.bd-lists .lists-month-days { flex: 1; grid-auto-rows: minmax(80px, 1fr); min-height: 0; border: solid var(--bd-rule); border-width: 1px 0 0 1px; overflow: auto; }
html.bd-lists .lists-day { min-width: 0; padding: 4px 5px; background: var(--bd-field); border: solid var(--bd-rule); border-width: 0 1px 1px 0; overflow: auto; }
html.bd-lists .lists-day.is-outside { background: var(--bd-bar); }
html.bd-lists .lists-day.is-over { background: var(--bd-tint); }
html.bd-lists .lists-day time { display: inline-grid; place-items: center; min-width: 22px; height: 22px; color: var(--bd-quiet); font-size: 12.5px; }
html.bd-lists .lists-day.is-today time { color: #fff; background: var(--bd-fill); border-radius: 11px; font-weight: 600; }
html.bd-lists .lists-chip { display: block; width: 100%; min-height: 0; margin: 2px 0 0; padding: 3px 7px; overflow: hidden; color: var(--bd-ink2); background: var(--bd-tint); border: 0; border-left: 3px solid var(--bd-accent2); border-radius: 3px; box-shadow: none; font: inherit; font-size: 12.5px; text-align: left; text-overflow: ellipsis; white-space: nowrap; cursor: pointer; }
}`;

  function monthWeeks(year, month) {
    const first = new Date(Date.UTC(year, month, 1));
    const start = 1 - ((first.getUTCDay() + 6) % 7);
    const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const weeks = [];
    for (let day = start; day <= days; day += 7)
      weeks.push(
        Array.from({ length: 7 }, (_, index) => {
          const date = new Date(Date.UTC(year, month, day + index));
          return {
            date: date.toISOString().slice(0, 10),
            inMonth: date.getUTCMonth() === first.getUTCMonth()
          };
        })
      );
    return weeks;
  }

  function itemsByDay(items, columnId) {
    const days = new Map();
    items.filter(item => item.values[columnId]).forEach(item => days.set(item.values[columnId], [...(days.get(item.values[columnId]) || []), item]));
    return days;
  }

  function groupItems(items, column, show = (_, value) => value || '') {
    const read = item => ((column.result ?? column.type) === 'date' ? item.values[column.id] || '' : show(column, item.values[column.id]));
    const found = new Set(items.map(read));
    const known = column.options || [];
    const others = [...found].filter(value => value && !known.includes(value)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    return [...known, ...others, '']
      .filter(value => found.has(value))
      .map(value => ({
        name: value || EMPTY,
        items: items.filter(item => read(item) === value)
      }));
  }

  /* ---------- drawing ---------- */
  let styled = false;
  function addStyles() {
    if (styled) return;
    styled = true;
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(STYLES);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  }

  const TILES = ['#0b6a5d', '#2f6fdb', '#7b4bb7', '#a34a12', '#a8325f', '#4d6b1d'];
  const titleOf = (list, item) => item.values[list.columns[0].id] || 'Untitled';

  function drawGallery({ list, items, make, shown, toneOf, openItem, drawPicture }) {
    const pictures = list.columns.filter(column => column.type === 'picture');
    if (!items.length) return make('div', { className: 'lists-gallery' }, [make('p', { text: 'No items to show.' })]);
    return make(
      'div',
      { className: 'lists-gallery' },
      items.map(item => {
        const title = titleOf(list, item);
        const picture = pictures.map(column => item.values[column.id]).find(Boolean);
        const cover = picture ? drawPicture(picture, 264, 148) : make('i', { text: [...title][0].toUpperCase() });
        if (!picture) cover.setAttribute('aria-hidden', 'true');
        cover.style.setProperty('--tile', TILES[[...title].reduce((sum, letter) => sum + letter.codePointAt(0), 0) % TILES.length]);
        const facts = list.columns
          .slice(1)
          .filter(column => column.type !== 'picture')
          .map(column => [column, shown(column, item.values[column.id])])
          .filter(([, value]) => value)
          .map(([column, value]) => make('small', {}, [column.name, typeof value === 'string' ? make('span', { text: value }) : value]));
        const tile = make('button', { type: 'button', className: 'lists-tile' }, [cover, make('div', {}, [make('b', { text: title }), ...facts])]);
        tile.dataset.tone = toneOf(item);
        tile.addEventListener('click', () => openItem(item));
        return tile;
      })
    );
  }

  function drawCalendar({ list, items, month, today, make, toneOf, openItem, newItem, moveItem, showMonth }) {
    const TYPE = 'application/x-brightdesk-item';
    const column = list.columns.find(item => item.type === 'date');
    if (!column)
      return make('div', { className: 'lists-calendar' }, [
        make('p', {
          text: 'A calendar needs a Date column. Add one with Add column.'
        })
      ]);
    const byDay = itemsByDay(items, column.id);
    const [year, number] = month.split('-').map(Number);
    const days = monthWeeks(year, number - 1)
      .flat()
      .map(day => {
        const chips = (byDay.get(day.date) || []).map(item => {
          const chip = make('button', {
            type: 'button',
            className: 'lists-chip',
            text: titleOf(list, item),
            title: titleOf(list, item),
            draggable: true
          });
          chip.dataset.tone = toneOf(item);
          chip.addEventListener('click', () => openItem(item));
          chip.addEventListener('dragstart', event => event.dataTransfer.setData(TYPE, item.id));
          return chip;
        });
        const cell = make('div', { className: 'lists-day', title: 'Double-click to add an item' }, [
          make('time', {
            text: String(Number(day.date.slice(8))),
            dateTime: day.date
          }),
          ...chips
        ]);
        cell.classList.toggle('is-outside', !day.inMonth);
        cell.classList.toggle('is-today', day.date === today);
        cell.addEventListener('dblclick', event => event.target.closest('button') || newItem(column.id, day.date));
        cell.addEventListener('dragover', event => {
          if (!event.dataTransfer.types.includes(TYPE)) return;
          event.preventDefault();
          cell.classList.add('is-over');
        });
        cell.addEventListener('dragleave', () => cell.classList.remove('is-over'));
        cell.addEventListener('drop', event => {
          event.preventDefault();
          moveItem(event.dataTransfer.getData(TYPE), column.id, day.date);
        });
        return cell;
      });
    const step = (caption, text, value) => {
      const button = make('button', { type: 'button', text, title: caption });
      button.setAttribute('aria-label', caption);
      button.addEventListener('click', () => showMonth(value));
      return button;
    };
    const shift = by => new Date(Date.UTC(year, number - 1 + by, 1)).toISOString().slice(0, 7);
    return make('div', { className: 'lists-calendar' }, [
      make('div', { className: 'lists-month-bar' }, [
        step('Today', 'Today', today.slice(0, 7)),
        step('Month before', '‹', shift(-1)),
        step('Next month', '›', shift(1)),
        make('h3', {
          text: monthTitle.title(year, number)
        })
      ]),
      make(
        'div',
        { className: 'lists-month-names' },
        ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(text => make('span', { text }))
      ),
      make('div', { className: 'lists-month-days' }, days)
    ]);
  }

  return {
    monthWeeks,
    itemsByDay,
    groupItems,
    addStyles,
    drawGallery,
    drawCalendar
  };
});
