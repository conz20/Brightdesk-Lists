// The separate Brightdesk Lists window: command row, side list, item grid, board and side pane.
(() => {
  'use strict';

  const frame = window.BrightdeskFrame;
  const { bar, make } = frame;
  const $ = id => document.getElementById(id);
  let pane = null;
  let view = 'items';
  let month = '';
  let groupBy = '';
  let editing = false;

  const TONES = {
    done: 'green',
    complete: 'green',
    completed: 'green',
    'in progress': 'blue',
    'not started': 'grey',
    blocked: 'red',
    overdue: 'red',
    high: 'red',
    medium: 'amber',
    low: 'grey'
  };
  const SPARE_TONES = ['violet', 'teal', 'amber', 'pink', 'blue', 'green'];

  function pill(text, options = []) {
    const tone = TONES[text.toLowerCase()] || SPARE_TONES[Math.max(0, options.indexOf(text)) % SPARE_TONES.length];
    return make('span', { className: `bd-pill is-${tone}`, text });
  }

  const readDate = value =>
    new Date(`${value}T12:00:00`).toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  const shownItems = list =>
    window.BrightdeskListsService.filterItems(list, {
      query: listQuery,
      status: listStatusFilter
    });
  const groupColumn = list => list.columns.find(column => column.type === 'choice');

  async function newList() {
    const name = await frame.ask('Name of the new list', '', {
      action: 'Create'
    });
    if (!name?.trim()) return;
    $('lists-new-name').value = name;
    $('lists-new-list-form').requestSubmit();
  }

  function newItem() {
    if (currentList()) openListRecordForm();
    else void newList();
  }

  function openBoard(list) {
    const column = groupColumn(list);
    const board = make('div', { className: 'lists-board' });
    const items = shownItems(list);
    const values = [...new Set([...(column?.options || []), ...items.map(item => item.values[column?.id] || '')])];
    (column ? values : []).forEach(value => {
      const inside = items.filter(item => (item.values[column.id] || '') === value);
      if (!value && !inside.length) return;
      const lane = make('section', { className: 'lists-lane' }, [make('h3', { text: `${value || 'None'}  ${inside.length}` })]);
      inside.forEach(item => {
        const card = make('button', { type: 'button', className: 'lists-card' }, [make('b', { text: item.values[list.columns[0].id] || 'Untitled' })]);
        list.columns.slice(1).forEach(other => {
          const words = item.values[other.id];
          if (words && other !== column)
            card.append(
              make('small', {
                text: other.type === 'date' ? readDate(words) : words
              })
            );
        });
        card.draggable = true;
        card.addEventListener('dragstart', event => event.dataTransfer.setData('application/x-brightdesk-item', item.id));
        card.addEventListener('click', () => openListRecordForm(item));
        lane.append(card);
      });
      lane.addEventListener('dragover', event => {
        if (event.dataTransfer.types.includes('application/x-brightdesk-item')) event.preventDefault();
      });
      lane.addEventListener('drop', event => {
        const moved = list.items.find(item => item.id === event.dataTransfer.getData('application/x-brightdesk-item'));
        if (!moved) return;
        event.preventDefault();
        replaceCurrentList(
          window.BrightdeskListsService.updateItem(list, moved.id, {
            values: { ...moved.values, [column.id]: value }
          })
        );
      });
      board.append(lane);
    });
    if (!column)
      board.append(
        make('p', {
          text: 'A board needs a Choice column. Add one with Add column.'
        })
      );
    return board;
  }

  const keepValue = (item, columnId, value) => {
    const list = currentList();
    try {
      const now = list.items.find(other => other.id === item.id);
      replaceCurrentList(window.BrightdeskListsService.updateItem(list, item.id, { values: { ...now.values, [columnId]: value } }));
    } catch (error) {
      frame.showMessage(error.message);
      renderListsWorkspace();
    }
  };

  function openOther(list) {
    const views = window.BrightdeskListsViews;
    const shared = { list, items: shownItems(list), make, readDate, openItem: openListRecordForm };
    if (view === 'board') return openBoard(list);
    if (view === 'gallery') return views.drawGallery({ ...shared, pill });
    month ||= new Date().toLocaleDateString('en-CA').slice(0, 7);
    return views.drawCalendar({
      ...shared,
      month,
      today: new Date().toLocaleDateString('en-CA'),
      newItem: (columnId, date) => {
        openListRecordForm();
        $('lists-record-form').elements.namedItem(columnId).value = date;
      },
      moveItem: (id, columnId, date) => {
        const item = list.items.find(other => other.id === id);
        if (item) keepValue(item, columnId, date);
      },
      showMonth: value => {
        month = value;
        renderListsWorkspace();
      }
    });
  }

  function openColumnMenu(heading, column) {
    const sort = direction => {
      $('lists-sort-column').value = column.id;
      $('lists-sort-direction').value = direction;
      $('lists-sort-direction').dispatchEvent(new Event('change'));
    };
    const dates = column.type === 'date';
    frame.menu(heading, column.name, [
      { caption: dates ? 'Older to newer' : 'A to Z', pick: () => sort('asc') },
      { caption: dates ? 'Newer to older' : 'Z to A', pick: () => sort('desc') },
      {
        caption: groupBy === column.id ? `Stop grouping by ${column.name}` : `Group by ${column.name}`,
        current: groupBy === column.id,
        pick: () => {
          groupBy = groupBy === column.id ? '' : column.id;
          renderListsWorkspace();
        }
      }
    ]);
  }

  // The cells become boxes, so many items can be changed without opening each one.
  function editCell(cell, item, column) {
    const value = item.values[column.id] || '';
    const field =
      column.type === 'choice'
        ? make(
            'select',
            {},
            ['', ...column.options].filter(option => option || !column.required).map(option => make('option', { value: option, text: option }))
          )
        : make('input', { type: column.type === 'date' ? 'date' : 'text' });
    field.value = value;
    field.className = 'lists-cell';
    field.setAttribute('aria-label', `${column.name}: ${item.values[currentList().columns[0].id]}`);
    field.addEventListener('change', () => {
      const place = [cell.parentElement.rowIndex, cell.cellIndex];
      keepValue(item, column.id, field.value);
      $('lists-table').rows[place[0]]?.cells[place[1]]?.querySelector('.lists-cell')?.focus();
    });
    cell.replaceChildren(field);
  }

  function arrangeTable(list, items) {
    const table = $('lists-table');
    [...table.tHead.rows[0].cells].slice(0, list.columns.length).forEach((heading, at) => {
      const column = list.columns[at];
      const button = make('button', { type: 'button', className: 'lists-heading', text: column.name, title: `Sort or group by ${column.name}` });
      button.setAttribute('aria-haspopup', 'true');
      button.addEventListener('click', () => openColumnMenu(button, column));
      heading.replaceChildren(button);
    });
    const column = list.columns.find(other => other.id === groupBy);
    if (!column || !items.length) return;
    const body = table.tBodies[0];
    const rows = new Map(items.map((item, index) => [item.id, body.rows[index]]));
    window.BrightdeskListsViews.groupItems(items, column).forEach(group => {
      const name = column.type === 'date' && group.items[0].values[column.id] ? readDate(group.name) : group.name;
      const cell = make('th', {
        className: 'lists-group',
        colSpan: list.columns.length + 1,
        text: `${column.name}: ${name} (${group.items.length})`,
        scope: 'rowgroup'
      });
      body.append(make('tr', {}, [cell]), ...group.items.map(item => rows.get(item.id)));
    });
  }

  function arrange() {
    window.BrightdeskListsViews.addStyles();
    document.querySelectorAll('#lists-wrap .lists-side-item').forEach(item => item.classList.add('bd-side-item'));
    document.querySelector(':is(.lists-board, .lists-gallery, .lists-calendar)')?.remove();
    const list = currentList();
    const scroll = document.querySelector('.lists-table-scroll');
    scroll.hidden = view !== 'items' && Boolean(list);
    document.querySelectorAll('[data-lists-view]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.listsView === view)));
    if (!list) return;
    if (view !== 'items') scroll.after(openOther(list));
    const items = shownItems(list);
    document.querySelectorAll('#lists-table tbody tr:not(:has(.lists-no-records))').forEach((row, index) => {
      list.columns.forEach((column, at) => {
        const value = items[index]?.values[column.id];
        if (editing) editCell(row.cells[at], items[index], column);
        else if (value && column.type === 'choice') row.cells[at].replaceChildren(pill(value, column.options));
        else if (value && column.type === 'date') row.cells[at].textContent = readDate(value);
        else if (!value) row.cells[at].textContent = '';
      });
      if (!editing) row.addEventListener('dblclick', () => openListRecordForm(items[index]));
    });
    arrangeTable(list, items);
    const none = document.querySelector('#lists-table .lists-no-records');
    if (none && !listQuery && !listStatusFilter) none.textContent = 'No items yet. Choose Add new item to start.';
  }

  const rows = () => {
    const list = currentList();
    return list ? shownItems(list).map(item => list.columns.map(column => item.values[column.id] || '')) : [];
  };
  const headings = () => currentList()?.columns.map(column => column.name) || [];

  function start() {
    const panel = $('lists-wrap');
    panel.classList.add('bd-panel');
    panel.querySelector('.lists-sidebar').classList.add('bd-side');
    panel.querySelector('.lists-sidebar b').textContent = 'My lists';
    pane = frame.addPane(panel);
    const record = $('lists-record-form');
    const holder = make('div', {}, [record]);
    pane.add('item', holder);
    pane.add('column', $('lists-column-form'));
    // The item form opens and closes itself, so the pane follows it.
    new MutationObserver(() => {
      if (!record.hidden) {
        // A new item starts with the first choice, so it can be saved straight away.
        if (!record.dataset.itemId) {
          record.querySelectorAll('select').forEach(select => {
            if (select.selectedIndex < 0) select.selectedIndex = 0;
          });
        }
        pane.show('item', record.dataset.itemId ? 'Edit item' : 'New item');
        record.querySelector('[type="submit"]').textContent = 'Save';
      } else if (pane.isOpen('item')) pane.hide();
    }).observe(record, {
      attributes: true,
      attributeFilter: ['hidden', 'data-item-id']
    });
    ['lists-sort-column', 'lists-sort-direction'].forEach(id =>
      $(id).addEventListener('change', () => {
        const column = $('lists-sort-column').value;
        $('lists-sort-button').click();
        $('lists-sort-column').value = column;
      })
    );
    const views = make('div', { className: 'lists-views' });
    [
      ['items', 'list', 'All items'],
      ['board', 'board', 'Board'],
      ['calendar', 'calendar', 'Calendar'],
      ['gallery', 'grid', 'Gallery']
    ].forEach(([id, icon, caption]) => {
      const button = make('button', { type: 'button' }, [frame.icon(icon, 16), caption]);
      button.dataset.listsView = id;
      button.addEventListener('click', () => {
        view = id;
        renderListsWorkspace();
      });
      views.append(button);
    });
    $('lists-detail').querySelector('header').append(views);
    frame.start({
      id: 'lists',
      layout: 'bar',
      productName: 'Brightdesk Lists',
      files: false,
      searchBox: 'lists-search',
      statusFrom: 'lists-status',
      create: [{ caption: 'New list', drawing: 'outline', pick: newList }],
      exportCaption: 'Save this list as CSV…',
      exportFile: () => frame.saveCsv(currentList()?.title || 'List', [headings(), ...rows()]),
      read: () => JSON.stringify(state.docs),
      write: storeDocuments,
      restore: text => {
        state.docs = JSON.parse(text);
        renderListsWorkspace();
      },
      subject: () => currentList()?.title || 'Lists',
      emailText: () => [headings(), ...rows()].map(row => row.join('\t')).join('\n'),
      printed: () => [
        make('h1', { text: currentList()?.title || 'Lists' }),
        make('p', { text: currentList()?.description || '' }),
        frame.printTable(headings(), rows())
      ],
      tabs: () => window.BrightdeskProductWindow.tabs,
      currentTab: () => 'home',
      openTab: () => {},
      renderRibbon: () => renderToolbar()
    });
  }

  window.BrightdeskProductWindow = Object.freeze({
    start,
    arrange,
    tabs: [['home', 'Home']],
    renderRibbon(toolbar) {
      bar(toolbar, 'plus', 'Add new item', newItem).classList.add('is-main');
      bar(
        toolbar,
        'table',
        editing ? 'Exit grid view' : 'Edit in grid view',
        () => {
          editing = !editing;
          view = 'items';
          renderListsWorkspace();
          renderToolbar();
        },
        { pressed: editing }
      );
      bar(toolbar, 'list', 'New list', () => void newList());
      bar(toolbar, 'columnAdd', 'Add column', () => (currentList() ? pane.show('column', 'Add a column') : void newList()));
      bar(toolbar, 'rename', 'Rename', () => void renameCurrentList());
      bar(toolbar, 'trash', 'Delete list', deleteCurrentList);
      const list = currentList();
      const look = (caption, width, choices, value, change) =>
        frame.choice(toolbar, {
          caption,
          width,
          choices,
          value: String(value ?? ''),
          pick: chosen => {
            const now = currentList();
            if (now) replaceCurrentList({ ...now, ...change(chosen) });
          }
        });
      const text = window.BrightdeskDocumentText;
      look('Font', 150, text.fontChoices(list?.fontFamily), list?.fontFamily, name => ({ fontFamily: text.normalizeFont(name) }));
      look('Font size', 62, text.sizeChoices(10), list?.fontSize, size => ({ fontSize: text.normalizeSize(size) }));
      bar(toolbar, 'share', 'Export', () => frame.saveCsv(currentList()?.title || 'List', [headings(), ...rows()]), {
        hint: 'Save this list as a file that spreadsheets can open'
      });
      window.BrightdeskDictation.addTool(toolbar, undefined, 'small');
      frame.addAppearanceMenu(toolbar);
    }
  });
})();
