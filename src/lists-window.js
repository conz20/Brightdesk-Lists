// The separate Brightdesk Lists window: command row, side list, item grid, board and side pane.
(() => {
  'use strict';

  const frame = window.BrightdeskFrame;
  const { bar, make } = frame;
  const $ = id => document.getElementById(id);
  let pane = null;
  let month = '';
  let panels = null;
  let details = null;
  let starter = null;
  let extras = null;
  let columnBoxes = null;
  let lookupBoxes = null;
  let many = null;
  const look = window.BrightdeskListsLook;
  const { now } = look;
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
  const shownItems = list => look.items(list, window.BrightdeskListsService.filterItems(list, { query: listQuery, status: listStatusFilter }));
  const shown = (column, value) => window.BrightdeskListsFields.shown(column, value, { pill, readDate });
  const toneOf = item => window.BrightdeskListsService.tonesOf(currentList(), item).item;
  // What is on show, with the hidden columns left out.
  const inView = list => ({ ...list, columns: look.columns(list) });
  const groupColumn = list => list.columns.find(column => column.type === 'choice');

  const newList = () => starter.open();
  function openList(id) {
    selectedListId = id;
    renderListsWorkspace();
  }
  function addList(list) {
    allLists().push(list);
    selectedListId = list.id;
    saveLists();
    renderListsWorkspace();
  }

  function newItem() {
    if (currentList()) openListRecordForm();
    else newList();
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
        look
          .columns(list)
          .slice(1)
          .forEach(other => {
            const value = shown(other, item.values[other.id]);
            if (value && other !== column) card.append(make('small', {}, [value]));
          });
        card.dataset.tone = toneOf(item);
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
    const shared = { list, items: shownItems(list), make, shown, toneOf, openItem: openListRecordForm };
    if (now.kind === 'board') return openBoard(list);
    if (now.kind === 'gallery') return views.drawGallery({ ...shared, list: inView(list), drawPicture: window.BrightdeskListsPictures.draw });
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
    const words = {
      date: ['Older to newer', 'Newer to older'],
      number: ['Smaller to larger', 'Larger to smaller'],
      currency: ['Smaller to larger', 'Larger to smaller'],
      yesno: ['No first', 'Yes first']
    }[window.BrightdeskListsService.kindOf(column)] || ['A to Z', 'Z to A'];
    const change = action => {
      try {
        replaceCurrentList(action(window.BrightdeskListsService, currentList()));
      } catch (error) {
        frame.showMessage(error.message);
      }
    };
    frame.menu(heading, column.name, [
      { caption: words[0], current: now.sort?.column === column.id && now.sort.direction === 'asc', pick: () => sort('asc') },
      { caption: words[1], current: now.sort?.column === column.id && now.sort.direction === 'desc', pick: () => sort('desc') },
      ...(now.sort
        ? [
            {
              caption: 'Stop sorting',
              pick: () => {
                now.sort = null;
                renderListsWorkspace();
              }
            }
          ]
        : []),
      ...(column.type === 'calculated' ? [{ caption: 'Change the calculation…', pick: () => extras.changeCalculation(column) }] : []),
      {
        caption: now.group === column.id ? `Stop grouping by ${column.name}` : `Group by ${column.name}`,
        current: now.group === column.id,
        pick: () => {
          now.group = now.group === column.id ? '' : column.id;
          renderListsWorkspace();
        }
      },
      ...(column.id === 'title'
        ? []
        : [
            {
              caption: 'Hide this column',
              pick: () => {
                now.hidden = [...now.hidden, column.id];
                renderListsWorkspace();
              }
            }
          ]),
      {
        caption: 'Rename this column…',
        pick: async () => {
          const name = await frame.ask('Column name', column.name);
          if (name !== null) change((service, list) => service.renameColumn(list, column.id, name));
        }
      },
      ...many.columnChoices(column),
      ...(column.builtIn
        ? []
        : [
            {
              caption: 'Delete this column',
              pick: () => {
                if (window.confirm(`Delete the ${column.name} column and everything in it?`)) change((service, list) => service.deleteColumn(list, column.id));
              }
            }
          ])
    ]);
  }

  // The cells become boxes, so many items can be changed without opening each one.
  function editCell(cell, item, column) {
    const parts = window.BrightdeskListsFields.make(column, item.values[column.id] ?? '', currentList());
    const [field] = parts;
    field.className = 'lists-cell';
    field.setAttribute('aria-label', `${column.name}: ${item.values[currentList().columns[0].id]}`);
    field.addEventListener('change', () => {
      const place = [cell.parentElement.rowIndex, cell.cellIndex];
      keepValue(item, column.id, window.BrightdeskListsFields.read(field));
      $('lists-table').rows[place[0]]?.cells[place[1]]?.querySelector('.lists-cell')?.focus();
    });
    cell.replaceChildren(...parts);
  }

  function arrangeTable(list, items) {
    const table = $('lists-table');
    [...table.tHead.rows[0].cells].slice(0, list.columns.length).forEach((heading, at) => {
      const column = list.columns[at];
      const button = make('button', { type: 'button', className: 'lists-heading', text: column.name, title: `Sort or group by ${column.name}` });
      button.setAttribute('aria-haspopup', 'true');
      button.addEventListener('click', () => openColumnMenu(button, column));
      heading.replaceChildren(...heading.querySelectorAll('.lists-choose'), button);
    });
    const column = list.columns.find(other => other.id === now.group);
    if (!column || !items.length) return;
    const body = table.tBodies[0];
    const rows = new Map(items.map((item, index) => [item.id, body.rows[index]]));
    window.BrightdeskListsViews.groupItems(items, column, window.BrightdeskListsService.show).forEach(group => {
      const name = window.BrightdeskListsService.kindOf(column) === 'date' && group.items[0].values[column.id] ? readDate(group.name) : group.name;
      const cell = make('th', {
        className: 'lists-group',
        colSpan: list.columns.length + 1,
        text: `${column.name}: ${name} (${group.items.length})`,
        scope: 'rowgroup'
      });
      body.append(make('tr', {}, [cell]), ...group.items.map(item => rows.get(item.id)));
    });
  }

  // Small signs next to the name when an item has files or comments.
  function addMarks(cell, item) {
    for (const [drawing, things, caption] of [
      ['attach', item.files, 'files'],
      ['comment', item.comments, 'comments']
    ]) {
      if (things?.length)
        cell.append(make('span', { className: 'lists-mark', title: `${things.length} ${caption}` }, [frame.icon(drawing, 14), String(things.length)]));
    }
  }

  const problem = words => make('span', { className: 'lists-problem', title: words, text: 'Cannot be worked out' });

  function arrange() {
    window.BrightdeskListsViews.addStyles();
    document.querySelectorAll('#lists-wrap .lists-side-item').forEach(item => item.classList.add('bd-side-item'));
    document.querySelector(':is(.lists-board, .lists-gallery, .lists-calendar)')?.remove();
    const list = currentList();
    const scroll = document.querySelector('.lists-table-scroll');
    scroll.hidden = now.kind !== 'items' && Boolean(list);
    if (!list) {
      many?.drawNothing();
      return;
    }
    window.BrightdeskListsService.refreshLookups(allLists());
    $('lists-status-filter').hidden = !list.columns.some(column => column.id === 'status');
    const seen = inView(list);
    panels?.drawStrip(document.querySelector('.lists-views'), list);
    panels?.refresh();
    extras?.refresh();
    if (now.sort) {
      $('lists-sort-column').value = now.sort.column;
      $('lists-sort-direction').value = now.sort.direction;
    }
    if (now.kind !== 'items') scroll.after(openOther(list));
    const items = shownItems(list);
    many?.draw(list, items);
    document.querySelectorAll('#lists-table tbody tr:not(:has(.lists-no-records))').forEach((row, index) => {
      const item = items[index];
      const tones = window.BrightdeskListsService.tonesOf(list, item);
      row.dataset.tone = tones.item;
      seen.columns.forEach((column, at) => {
        const cell = row.cells[at];
        if (editing) editCell(cell, item, column);
        else cell.replaceChildren(item.problems?.[column.id] ? problem(item.problems[column.id]) : shown(column, item.values[column.id]));
        if (tones.cells[column.id]) cell.dataset.tone = tones.cells[column.id];
        cell.classList.toggle('is-number', window.BrightdeskListsService.isNumber(column));
      });
      if (!editing) addMarks(row.cells[0], item);
      if (!editing) row.addEventListener('dblclick', () => openListRecordForm(items[index]));
    });
    many?.drawTable($('lists-table'), list, seen.columns, items);
    arrangeTable(seen, items);
    const none = document.querySelector('#lists-table .lists-no-records');
    if (none)
      none.textContent =
        now.folder || (list.items.length && look.hasFolders())
          ? 'No items in this folder.'
          : list.items.length
            ? 'No items fit these filters.'
            : 'No items yet. Choose Add new item to start.';
  }

  const rows = () => {
    const list = currentList();
    return list
      ? shownItems(list).map(item =>
          look
            .columns(list)
            .map(column =>
              window.BrightdeskListsService.kindOf(column) === 'date'
                ? item.values[column.id] || ''
                : window.BrightdeskListsService.show(column, item.values[column.id])
            )
        )
      : [];
  };
  // A spreadsheet gets plain numbers, so it can add them up.
  const sheetRows = () => {
    const list = currentList();
    const read = (column, value) =>
      window.BrightdeskListsService.isNumber(column)
        ? (value ?? '')
        : window.BrightdeskListsService.kindOf(column) === 'date'
          ? value || ''
          : window.BrightdeskListsService.show(column, value);
    return list ? shownItems(list).map(item => look.columns(list).map(column => read(column, item.values[column.id]))) : [];
  };
  const headings = () => (currentList() ? look.columns(currentList()).map(column => column.name) : []);

  // Files of deleted items are let go when the program opens, but only when the saved lists could be read.
  function tidyFiles() {
    try {
      JSON.parse(localStorage.getItem('brightdesk-docs-v3') || 'null');
    } catch {
      return;
    }
    const deleted = (activeDoc().listBin || []).map(entry => entry.list);
    window.BrightdeskListsFiles.tidy(window.BrightdeskListsService.filesIn([...allLists(), ...deleted])).catch(error =>
      console.warn('Unused files could not be removed.', error)
    );
  }

  function start() {
    const panel = $('lists-wrap');
    panel.classList.add('bd-panel');
    panel.querySelector('.lists-sidebar').classList.add('bd-side');
    panel.querySelector('.lists-sidebar b').textContent = 'My lists';
    pane = frame.addPane(panel);
    const record = $('lists-record-form');
    many = window.BrightdeskListsItems.create({
      frame,
      pane,
      current: currentList,
      replace: replaceCurrentList,
      render: renderListsWorkspace,
      docs: activeDoc,
      lists: allLists,
      openList,
      readDate
    });
    many.letGo();
    many.whenOpened(openListRecordForm);
    document.querySelector('.lists-table-scroll').before(many.strip, many.bar);
    $('lists-sidebar-items').after(many.opener);
    details = window.BrightdeskListsDetails.create({ frame, current: currentList, replace: replaceCurrentList, versions: many.versions });
    const holder = make('div', {}, [record, details.part]);
    pane.add('item', holder);
    pane.add('column', $('lists-column-form'));
    extras = window.BrightdeskListsPanes.create({ frame, current: currentList, replace: replaceCurrentList, pane });
    columnBoxes = extras.calculation();
    $('lists-column-formula-wrap').append(columnBoxes.part);
    lookupBoxes = many.lookupBoxes();
    $('lists-column-formula-wrap').after(lookupBoxes.part);
    $('lists-column-type').addEventListener('change', () => {
      columnBoxes.refresh();
      lookupBoxes.refresh($('lists-column-type').value === 'lookup');
    });
    $('lists-column-form').addEventListener('reset', () => {
      columnBoxes.clear();
      setTimeout(() => $('lists-column-type').dispatchEvent(new Event('change')));
    });
    starter = window.BrightdeskListsNew.create({ frame, docs: () => state.docs, lists: allLists, add: addList });
    // The item form opens and closes itself, so the pane follows it.
    new MutationObserver(() => {
      if (!record.hidden) {
        details.show(record.dataset.itemId);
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
    panels = look.create({
      frame,
      pane,
      current: currentList,
      replace: replaceCurrentList,
      render: renderListsWorkspace,
      search: () => ({ query: listQuery, status: listStatusFilter }),
      setSearch(query, status) {
        listQuery = $('lists-search').value = query;
        listStatusFilter = $('lists-status-filter').value = status;
      }
    });
    tidyFiles();
    // TODAY() gives another answer every day, so calculations are looked at again when the window opens.
    allLists().forEach(list => window.BrightdeskListsService.workOut(list));
    window.brightdesk.onOpenReminder(({ list, item }) => {
      if (!allLists().some(other => other.id === list)) return;
      openList(list);
      const found = currentList().items.find(other => other.id === item);
      if (found) openListRecordForm(found);
    });
    window.BrightdeskListsReminders.begin({
      lists: allLists,
      async show(note) {
        let isShown = false;
        try {
          isShown = await window.brightdesk.showReminder(note);
        } catch (error) {
          console.warn('The computer could not show a reminder.', error);
        }
        // Some Linux desktops have no messages of their own. The window then shows it.
        if (!isShown) frame.dialog({ title: note.title, content: [make('p', { text: note.body })] });
      }
    });
    $('lists-detail').querySelector('header').append(views);
    const service = window.BrightdeskListsService;
    const printing = window.BrightdeskListsPrint.create({
      make,
      printTable: frame.printTable,
      current: currentList,
      columnsOf: look.columns,
      shownItems,
      chosen: many.chosen,
      textOf: (column, item) => (service.kindOf(column) === 'date' ? item.values[column.id] || '' : service.show(column, item.values[column.id])),
      totalsRow: many.totalsRow
    });
    frame.start({
      id: 'lists',
      layout: 'bar',
      productName: 'Brightdesk Lists',
      files: false,
      searchBox: 'lists-search',
      statusFrom: 'lists-status',
      create: [
        { caption: 'New list', drawing: 'outline', pick: () => newList() },
        { caption: 'List from CSV or Excel', about: 'Start from a file', picture: 'list-from-file', pick: () => void starter.importFile() }
      ],
      templates: {
        items: window.BrightdeskListsTemplates.items,
        open: (id, { examples }) => addList(window.BrightdeskListsTemplates.build(window.BrightdeskListsService, id, { withExamples: examples })),
        own: window.brightdesk.templates && {
          list: () => window.brightdesk.templates.list(),
          import: () => window.brightdesk.templates.import(),
          open: id => starter.importFile(() => window.brightdesk.templates.open(id)),
          preview: id => window.brightdesk.templates.preview(id),
          remove: id => window.brightdesk.templates.remove(id),
          findOnline: () => window.brightdesk.templates.findOnline()
        },
        examples: 'With a few example items',
        note: 'The picture shows what opens. You can change everything, and delete the examples when you no longer need them.',
        shape: '2 / 1',
        width: 250,
        first: 4
      },
      exportCaption: 'Save this list as CSV…',
      exportFile: () => frame.saveCsv(currentList()?.title || 'List', [headings(), ...sheetRows()]),
      read: () => JSON.stringify(state.docs),
      write: storeDocuments,
      restore: text => {
        state.docs = JSON.parse(text);
        renderListsWorkspace();
      },
      subject: () => currentList()?.title || 'Lists',
      emailText: () => [headings(), ...rows()].map(row => row.join('\t')).join('\n'),
      scopes: printing.scopes,
      chooseScope: printing.choose,
      printed: printing.printed,
      tabs: () => window.BrightdeskProductWindow.tabs,
      currentTab: () => 'home',
      openTab: () => {},
      renderRibbon: () => renderToolbar()
    });
  }

  window.BrightdeskProductWindow = Object.freeze({
    start,
    arrange,
    readCalculation: () => ({ ...columnBoxes?.read(), ...($('lists-column-type').value === 'lookup' ? lookupBoxes.read() : {}) }),
    items: () => many,
    tabs: [['home', 'Home']],
    renderRibbon(toolbar) {
      bar(toolbar, 'plus', 'Add new item', newItem).classList.add('is-main');
      bar(
        toolbar,
        'table',
        editing ? 'Exit grid view' : 'Edit in grid view',
        () => {
          editing = !editing;
          now.kind = 'items';
          renderListsWorkspace();
          renderToolbar();
        },
        { pressed: editing }
      );
      bar(toolbar, 'list', 'New list', () => newList());
      bar(toolbar, 'inbox', 'Import', () => void starter.importFile(), { hint: 'Make a list from a CSV or Excel file' });
      bar(toolbar, 'columnAdd', 'Add column', () => {
        if (!currentList()) return newList();
        columnBoxes.refresh();
        return pane.show('column', 'Add a column');
      });
      const need = action => () => (currentList() ? action() : newList());
      bar(
        toolbar,
        'filter',
        'Filter',
        need(() => panels.showFilter())
      );
      bar(
        toolbar,
        'palette',
        'Colour rules',
        need(() => panels.showColours())
      );
      bar(
        toolbar,
        'bell',
        'Reminders',
        need(() => extras.showReminders())
      );
      bar(toolbar, 'rename', 'Rename', () => void renameCurrentList()).classList.add('is-short');
      bar(toolbar, 'trash', 'Delete list', deleteCurrentList).classList.add('is-short');
      const list = currentList();
      // Beside the sort choices, where there is room for them.
      const row = document.querySelector('#lists-detail .lists-toolbar');
      const textLook = row.querySelector('.lists-text-look') ?? document.createElement('span');
      textLook.className = 'lists-text-look';
      textLook.replaceChildren();
      $('lists-sort-direction').after(textLook);
      const addChoice = (caption, width, choices, value, change) =>
        frame.choice(textLook, {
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
      // The shared font list finds these two by this name, because their labels change with the language.
      addChoice('Font', 150, text.fontChoices(list?.fontFamily), list?.fontFamily, name => ({ fontFamily: text.normalizeFont(name) })).dataset.fontMenu = 'font';
      addChoice('Font size', 62, text.sizeChoices(10), list?.fontSize, size => ({ fontSize: text.normalizeSize(size) })).dataset.fontMenu = 'size';
      bar(toolbar, 'share', 'Export', () => frame.saveCsv(currentList()?.title || 'List', [headings(), ...sheetRows()]), {
        hint: 'Save this list as a file that spreadsheets can open'
      }).classList.add('is-short');
      window.BrightdeskDictation.addTool(toolbar, undefined, 'small');
      frame.addAppearanceMenu(toolbar);
    }
  });
})();
