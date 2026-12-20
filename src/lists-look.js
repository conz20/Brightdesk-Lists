// How a list is looked at: the kind of view, filters, hidden columns, order and groups, and the views that were saved.
window.BrightdeskListsLook = (() => {
  'use strict';

  const service = window.BrightdeskListsService;
  const KINDS = [
    ['items', 'list', 'All items'],
    ['board', 'board', 'Board'],
    ['calendar', 'calendar', 'Calendar'],
    ['gallery', 'grid', 'Gallery']
  ];
  const TONE_NAMES = {
    red: 'Red',
    amber: 'Amber',
    green: 'Green',
    teal: 'Teal',
    blue: 'Blue',
    violet: 'Violet',
    pink: 'Pink',
    grey: 'Grey'
  };
  const plain = () => ({
    kind: 'items',
    group: '',
    sort: null,
    filters: [],
    hidden: [],
    view: null,
    folder: ''
  });
  const now = { listId: null, ...plain() };

  // Another list starts without the filters of the one before.
  function follow(list) {
    if (now.listId === list.id) return;
    Object.assign(now, plain(), { listId: list.id });
  }
  function columns(list) {
    follow(list);
    return list.columns.filter((column, index) => index === 0 || !now.hidden.includes(column.id));
  }
  // Folders are for looking around. A search, a filter or a group always looks in all of them.
  function hasFolders() {
    return now.kind === 'items' && !now.filters.length && !now.group && !listQuery && !listStatusFilter;
  }
  function items(list, found) {
    follow(list);
    if (now.folder && !(list.folders || []).some(folder => folder.id === now.folder)) now.folder = '';
    const here = hasFolders() ? service.inFolder(list, found, now.folder) : found;
    const fit = service.fitting(list, here, now.filters);
    return now.sort ? service.sortItems(fit, now.sort.column, now.sort.direction) : fit;
  }

  function create({ frame, current, replace, render, pane, search, setSearch }) {
    const { make, icon } = frame;
    const snapshot = () => ({
      kind: now.kind,
      query: search().query,
      status: search().status,
      filters: now.filters,
      hidden: now.hidden,
      sort: now.sort,
      group: now.group
    });
    const savedView = list => (list.views || []).find(view => view.id === now.view) || null;
    function isChanged(view) {
      const { id: _id, name: _name, ...kept } = view;
      const mine = snapshot();
      return Object.keys(mine).some(key => JSON.stringify(mine[key]) !== JSON.stringify(kept[key]));
    }
    function attempt(action) {
      try {
        replace(action(current()));
        return true;
      } catch (error) {
        frame.showMessage(error.message);
        return false;
      }
    }

    /* ---------- saved views ---------- */
    function open(view) {
      const { id = null, kind, filters = [], hidden = [], sort = null, group = '', query = '', status = '' } = view;
      Object.assign(now, structuredClone({ kind, filters, hidden, sort, group }), { view: id });
      setSearch(query, status);
      if (pane.isOpen('filter')) drawFilter();
      render();
    }
    function openKind(kind) {
      if (kind === 'items') open({ kind });
      else {
        now.kind = kind;
        now.view = null;
        render();
      }
    }
    async function saveNew() {
      const name = await frame.ask('Name of this view', '', {
        action: 'Save view'
      });
      if (name === null) return;
      const id = crypto.randomUUID();
      const view = now.view;
      now.view = id;
      if (!attempt(list => service.keepView(list, { name, ...snapshot() }, { id }))) now.view = view;
      render();
    }
    function openMenu(button, view) {
      frame.menu(button, view.name, [
        ...(isChanged(view)
          ? [
              {
                caption: 'Save the changes to this view',
                pick: () => attempt(list => service.keepView(list, { ...view, ...snapshot() }))
              }
            ]
          : []),
        { caption: 'Save as a new view…', pick: () => void saveNew() },
        {
          caption: 'Rename…',
          pick: async () => {
            const name = await frame.ask('Name of this view', view.name);
            if (name !== null) attempt(list => service.keepView(list, { ...view, name }));
          }
        },
        {
          caption: 'Delete this view',
          pick: () => {
            if (!window.confirm(`Delete the view “${view.name}”? Your items stay as they are.`)) return;
            attempt(list => service.dropView(list, view.id));
            open({ kind: 'items' });
          }
        }
      ]);
    }
    function drawStrip(strip, list) {
      const button = (caption, drawing, pressed, action) => {
        const part = make('button', { type: 'button' }, [icon(drawing, 16), caption]);
        if (pressed !== null) part.setAttribute('aria-pressed', String(pressed));
        part.addEventListener('click', () => action(part));
        return part;
      };
      const kinds = KINDS.map(([kind, drawing, caption]) => button(caption, drawing, !now.view && now.kind === kind, () => openKind(kind)));
      const saved = (list.views || []).map(view => {
        const drawing = KINDS.find(([kind]) => kind === view.kind)?.[1] || 'list';
        const isOpen = now.view === view.id;
        const part = button(isOpen && isChanged(view) ? `${view.name} *` : view.name, drawing, isOpen, self => (isOpen ? openMenu(self, view) : open(view)));
        part.title = isOpen ? 'Choose again to save, rename or delete this view' : view.name;
        return part;
      });
      const isPlain = !now.filters.length && !now.hidden.length && !now.sort && !now.group && now.kind === 'items' && !search().query && !search().status;
      const add = now.view || isPlain ? [] : [button('Save view', 'plus', null, () => void saveNew())];
      strip.replaceChildren(...kinds, ...saved, ...add);
    }

    /* ---------- one test: column, what it checks, and with what ---------- */
    function drawTest(test, at, change, remove) {
      const list = current();
      const column = list.columns.find(item => item.id === test.column) || list.columns[0];
      const tests = service.testsFor(column);
      const pick = (caption, choices, value, action) => {
        const box = make(
          'select',
          {},
          choices.map(([id, text]) => make('option', { value: id, text }))
        );
        box.value = value;
        box.setAttribute('aria-label', `${caption} ${at}`);
        box.addEventListener('change', () => action(box.value));
        return box;
      };
      const parts = [
        pick(
          'Column of test',
          list.columns.map(item => [item.id, item.name]),
          column.id,
          id =>
            change(
              {
                column: id,
                is: Object.keys(service.testsFor(list.columns.find(item => item.id === id)))[0],
                value: ''
              },
              true
            )
        ),
        pick('Test', Object.entries(tests), test.is, is => change({ is }, true))
      ];
      if (service.needsValue(test.is)) {
        const plainColumn = {
          ...column,
          required: false,
          type: ['person', 'location', 'memo', 'lookup'].includes(service.kindOf(column)) ? 'text' : service.kindOf(column)
        };
        const [box] = window.BrightdeskListsFields.make(plainColumn, test.value ?? '', list);
        box.setAttribute('aria-label', `Value of test ${at}`);
        box.addEventListener(box.type === 'text' ? 'input' : 'change', () => change({ value: box.value }, false));
        parts.push(box);
      }
      const cross = make('button', { type: 'button', className: 'lists-x', title: 'Remove' }, [icon('close', 15)]);
      cross.setAttribute('aria-label', `Remove test ${at}`);
      cross.addEventListener('click', remove);
      return make('div', { className: 'lists-test' }, [...parts, cross]);
    }
    const firstTest = () => {
      const [column] = current().columns;
      return {
        column: column.id,
        is: Object.keys(service.testsFor(column))[0],
        value: ''
      };
    };
    const addButton = (text, action) => {
      const button = make('button', {
        type: 'button',
        className: 'secondary',
        text
      });
      button.addEventListener('click', action);
      return button;
    };

    /* ---------- filters and columns ---------- */
    const filterPart = make('div', { className: 'lists-look' });
    function drawFilter() {
      const list = current();
      follow(list);
      const change = (index, patch, again) => {
        now.filters = now.filters.map((test, place) => (place === index ? { ...test, ...patch } : test));
        if (again) drawFilter();
        render();
      };
      const set = filters => {
        now.filters = filters;
        drawFilter();
        render();
      };
      const tests = now.filters.map((test, index) =>
        drawTest(
          test,
          index + 1,
          (patch, again) => change(index, patch, again),
          () => set(now.filters.filter((_, place) => place !== index))
        )
      );
      const ticks = list.columns.slice(1).map(column => {
        const box = make('input', {
          type: 'checkbox',
          checked: !now.hidden.includes(column.id)
        });
        box.addEventListener('change', () => {
          now.hidden = box.checked ? now.hidden.filter(id => id !== column.id) : [...now.hidden, column.id];
          render();
        });
        return make('label', { className: 'lists-tick' }, [box, column.name]);
      });
      filterPart.replaceChildren(
        make('h3', { text: 'Show items where' }),
        ...(tests.length ? tests : [make('p', { text: 'Every item is shown.' })]),
        addButton('Add a filter', () => set([...now.filters, firstTest()])),
        make('h3', { text: 'Columns to show' }),
        ...ticks
      );
    }

    /* ---------- colour rules ---------- */
    const colourPart = make('div', { className: 'lists-look' });
    function drawColours() {
      const rules = current().rules || [];
      const set = (next, again) => {
        attempt(list => service.setRules(list, next));
        if (again) drawColours();
      };
      const swap = (index, patch) => (current().rules || []).map((rule, place) => (place === index ? { ...rule, ...patch } : rule));
      const blocks = rules.map((rule, index) => {
        const test = drawTest(
          rule,
          index + 1,
          (patch, again) => set(swap(index, patch), again),
          () =>
            set(
              (current().rules || []).filter((_, place) => place !== index),
              true
            )
        );
        const colours = service.tones.map(tone => {
          const box = make('input', {
            type: 'radio',
            name: `lists-tone-${index}`,
            checked: rule.tone === tone
          });
          box.setAttribute('aria-label', TONE_NAMES[tone]);
          box.addEventListener('change', () => set(swap(index, { tone })));
          return make(
            'label',
            {
              className: `lists-tone bd-pill is-${tone}`,
              title: TONE_NAMES[tone]
            },
            [box]
          );
        });
        const whole = make('input', { type: 'checkbox', checked: rule.whole });
        whole.addEventListener('change', () => set(swap(index, { whole: whole.checked })));
        return make('section', { className: 'lists-rule' }, [
          test,
          make('div', { className: 'lists-tones' }, colours),
          make('label', { className: 'lists-tick' }, [whole, 'Colour the whole item'])
        ]);
      });
      colourPart.replaceChildren(
        ...(blocks.length
          ? blocks
          : [
              make('p', {
                text: 'Give items a colour when they fit a rule, such as a date that has passed or an amount that is low.'
              })
            ]),
        addButton('Add a colour rule', () => set([...(current().rules || []), { ...firstTest(), tone: 'amber', whole: false }], true)),
        ...(blocks.length > 1
          ? [
              make('p', {
                text: 'When two rules fit, the one nearer the top is used.'
              })
            ]
          : [])
      );
    }

    pane.add('filter', filterPart);
    pane.add('colours', colourPart);
    const toggle = (id, title, draw) => {
      if (pane.isOpen(id)) return pane.hide();
      draw();
      return pane.show(id, title);
    };
    return {
      drawStrip,
      showFilter: () => toggle('filter', 'Filter and columns', drawFilter),
      showColours: () => toggle('colours', 'Colour rules', drawColours),
      // After Undo or another list, an open pane shows what is there now.
      refresh() {
        if (!current()) return;
        if (pane.isOpen('filter') && filterPart.dataset.list !== current().id) drawFilter();
        filterPart.dataset.list = current().id;
        if (pane.isOpen('colours') && !colourPart.contains(document.activeElement)) drawColours();
      }
    };
  }

  return Object.freeze({ now, columns, items, hasFolders, create });
})();
