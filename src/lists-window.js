// The separate Brightdesk Lists window: command row, side list, item grid, board and side pane.
(() => {
  'use strict';

  const frame = window.BrightdeskFrame;
  const { bar, make } = frame;
  const $ = id => document.getElementById(id);
  let pane = null;
  let view = 'items';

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

  function arrange() {
    document.querySelectorAll('#lists-wrap .lists-side-item').forEach(item => item.classList.add('bd-side-item'));
    document.querySelector('.lists-board')?.remove();
    const list = currentList();
    const scroll = document.querySelector('.lists-table-scroll');
    scroll.hidden = view === 'board' && Boolean(list);
    document.querySelectorAll('[data-lists-view]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.listsView === view)));
    if (!list) return;
    if (view === 'board') scroll.after(openBoard(list));
    const items = shownItems(list);
    document.querySelectorAll('#lists-table tbody tr:not(:has(.lists-no-records))').forEach((row, index) => {
      list.columns.forEach((column, at) => {
        const value = items[index]?.values[column.id];
        if (value && column.type === 'choice') row.cells[at].replaceChildren(pill(value, column.options));
        else if (value && column.type === 'date') row.cells[at].textContent = readDate(value);
        else if (!value) row.cells[at].textContent = '';
      });
      row.addEventListener('dblclick', () => openListRecordForm(items[index]));
    });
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
      ['board', 'board', 'Board']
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
      bar(toolbar, 'list', 'New list', () => void newList());
      bar(toolbar, 'columnAdd', 'Add column', () => (currentList() ? pane.show('column', 'Add a column') : void newList()));
      bar(toolbar, 'rename', 'Rename', () => void renameCurrentList());
      bar(toolbar, 'trash', 'Delete list', deleteCurrentList);
      bar(toolbar, 'table', 'Export', () => frame.saveCsv(currentList()?.title || 'List', [headings(), ...rows()]), {
        hint: 'Save this list as a file that spreadsheets can open'
      });
      window.BrightdeskDictation.addTool(toolbar, undefined, 'small');
      frame.addAppearanceMenu(toolbar);
    }
  });
})();
