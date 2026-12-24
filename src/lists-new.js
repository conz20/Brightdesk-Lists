// Starting a list: an empty one, a ready-made one, a copy of one of your own, or one from a CSV or Excel file.
window.BrightdeskListsNew = (() => {
  'use strict';

  const KINDS = [
    ['title', 'Name of the item'],
    ['text', 'Text'],
    ['memo', 'Long text'],
    ['number', 'Number'],
    ['currency', 'Currency'],
    ['date', 'Date'],
    ['choice', 'Choice'],
    ['yesno', 'Yes or No'],
    ['person', 'Person'],
    ['location', 'Place'],
    ['', 'Leave out']
  ];
  const SAMPLE = 5;
  // What a page can keep on this computer, in characters, with some room left for other things.
  const ROOM = 4_800_000;
  const DOCS = 'brightdesk-docs-v3';
  // A day and month that could be either way round are read the way this computer writes them.
  const localOrder = () =>
    new Intl.DateTimeFormat().formatToParts(new Date()).find(part => part.type === 'month' || part.type === 'day').type === 'month' ? 'mdy' : 'dmy';
  const many = (count, word) => `${count.toLocaleString()} ${word}${count === 1 ? '' : 's'}`;

  // `docs` gives everything that is kept, `add` puts a new list at the end and opens it.
  function create({ frame, docs, lists, add }) {
    const { make, icon, dialog, showMessage } = frame;
    const service = window.BrightdeskListsService;
    const reader = window.BrightdeskTableImport;
    const importing = window.BrightdeskListsImport;
    const templates = window.BrightdeskListsTemplates;

    function fits(list) {
      let used = 0;
      for (let at = 0; at < localStorage.length; at += 1) {
        const key = localStorage.key(at);
        if (key !== DOCS) used += key.length + localStorage.getItem(key).length;
      }
      return used + JSON.stringify(docs()).length + JSON.stringify(list).length <= ROOM;
    }
    const selectOf = (label, choices, value) => {
      const box = make(
        'select',
        { className: 'bd-select' },
        choices.map(([id, text]) => make('option', { value: id, text }))
      );
      box.setAttribute('aria-label', label);
      if (value !== undefined) box.value = value;
      return box;
    };
    const labelled = (text, box) => make('label', { className: 'lists-new-field' }, [text, box]);

    /* ---------- a file ---------- */
    // `load` gives the rows: the chosen file, or an imported template.
    async function importFile(load = () => window.brightdesk.readTableFile()) {
      let file;
      try {
        file = await load();
      } catch (error) {
        const words = error.message.replace(/^Error invoking remote method '[^']+': (?:Error: )?/, '');
        dialog({
          title: 'The file was not brought in',
          content: [make('p', { text: words })]
        });
        return;
      }
      if (!file) return;

      const isSeveral = file.sheets.length > 1;
      const sheet = selectOf(
        'Sheet',
        file.sheets.map((item, at) => [String(at), item.name])
      );
      const name = make('input', {
        type: 'text',
        maxLength: 100,
        value: isSeveral ? file.sheets[0].name : file.title
      });
      const names = make('input', { type: 'checkbox' });
      const preview = make('div', { className: 'lists-import-preview' });
      preview.tabIndex = 0;
      preview.setAttribute('role', 'region');
      preview.setAttribute('aria-label', 'The first items of the file');
      const about = make('p', { className: 'lists-import-about' });
      about.setAttribute('role', 'status');
      const TURN = {
        yesno: 'checkbox',
        number: 'number',
        currency: 'currency',
        date: 'date'
      };
      let plan = null;

      function count() {
        const lost = plan.columns.reduce((sum, column, at) => {
          const type = TURN[column.type];
          if (!type) return sum;
          return (
            sum + plan.records.filter(record => String(record[at] ?? '').trim() && reader.convert(record[at], { type, order: column.order }) === null).length
          );
        }, 0);
        about.textContent = `${many(plan.records.length, 'item')}.${lost ? ` ${many(lost, 'value')} do not suit the chosen kind and will be empty.` : ''}`;
      }
      function show() {
        plan = importing.plan(reader, file.sheets[Number(sheet.value)].rows, {
          names: names.checked,
          order: localOrder()
        });
        const kinds = plan.columns.map(column => selectOf(`Kind of ${column.name}`, KINDS, column.type));
        kinds.forEach((kind, at) =>
          kind.addEventListener('change', () => {
            // Only one column can name the items.
            if (kind.value === 'title')
              plan.columns.forEach((other, place) => {
                if (place !== at && other.type === 'title') other.type = kinds[place].value = 'text';
              });
            plan.columns[at].type = kind.value;
            count();
          })
        );
        const line = (cells, tag, more) =>
          make(
            'tr',
            {},
            cells.map(cell => make(tag, more, [cell]))
          );
        const words = value => (typeof value === 'boolean' ? (value ? 'Yes' : 'No') : String(value ?? ''));
        preview.replaceChildren(
          make('table', {}, [
            make('thead', {}, [
              line(
                plan.columns.map(column => column.name),
                'th',
                { scope: 'col' }
              ),
              line(kinds, 'td')
            ]),
            make(
              'tbody',
              {},
              plan.records.slice(0, SAMPLE).map(record => line(record.map(words), 'td'))
            )
          ])
        );
        count();
      }
      const begin = () => {
        names.checked = reader.hasNames(file.sheets[Number(sheet.value)].rows);
        show();
      };
      sheet.addEventListener('change', () => {
        name.value = file.sheets[Number(sheet.value)].name;
        begin();
      });
      names.addEventListener('change', show);
      begin();

      const box = dialog({
        title: 'New list from a file',
        content: [
          make('p', {
            text: 'Each line of the file becomes an item. The file itself is not changed.'
          }),
          make('div', { className: 'lists-new-row' }, [labelled('Name of the list', name), ...(isSeveral ? [labelled('Sheet', sheet)] : [])]),
          make('label', { className: 'lists-new-tick' }, [names, 'The first line holds the names of the columns']),
          preview,
          about
        ],
        action: 'Create list',
        onAction: () => {
          try {
            if (!plan.records.length) return 'There are no items below the names.';
            const list = importing.toList(service, reader, {
              name: name.value,
              ...plan
            });
            if (!fits(list))
              return 'This list does not fit in the space Brightdesk Lists has on this computer. Leave out some columns, or split the file. Nothing was changed.';
            add(list);
            showMessage(`${many(plan.records.length, 'item')} brought in to ${list.title}`);
            return undefined;
          } catch (error) {
            return error.message;
          }
        }
      });
      box.classList.add('lists-wide');
    }

    /* ---------- an empty list, a template or a copy ---------- */
    function open() {
      const name = make('input', { type: 'text', maxLength: 100 });
      const about = make('p', { className: 'lists-new-about' });
      about.setAttribute('role', 'status');
      const own = selectOf(
        'List to copy',
        lists().map(list => [list.id, list.title])
      );
      const ownRow = labelled('List to copy', own);
      const tick = make('input', { type: 'checkbox', checked: true });
      const tickRow = make('label', { className: 'lists-new-tick', hidden: true }, [tick, 'With a few example items']);
      const copied = () => lists().find(list => list.id === own.value);
      let chosen = null;
      let typed = false;
      name.addEventListener('input', () => {
        typed = true;
      });

      const cards = [];
      function pick(card, choice) {
        chosen = choice;
        for (const other of cards) other.setAttribute('aria-pressed', String(other === card));
        ownRow.hidden = choice.id !== 'copy';
        tickRow.hidden = !choice.examples;
        if (!typed) name.value = choice.suggest();
        about.textContent = `Columns: ${choice.columns().join(', ')}.`;
        name.focus();
      }
      function addCard(choice) {
        const card = make('button', { type: 'button', className: `lists-new-card${choice.picture ? ' has-picture' : ''}` }, [
          choice.picture ? window.BrightdeskTemplateGallery.small(choice.picture) : icon(choice.drawing, 22),
          make('span', {}, [make('b', { text: choice.name }), make('small', { text: choice.about })])
        ]);
        if (choice.columns) {
          card.setAttribute('aria-pressed', 'false');
          card.addEventListener('click', () => pick(card, choice));
        } else card.addEventListener('click', choice.run);
        cards.push(card);
        return card;
      }
      own.addEventListener('change', () =>
        pick(
          cards.find(card => card.getAttribute('aria-pressed') === 'true'),
          chosen
        )
      );

      const blank = {
        id: 'blank',
        picture: 'blank',
        name: 'Empty list',
        about: 'Start with a few columns and add your own.',
        columns: () => service.createList({ title: 'x' }).columns.map(column => column.name),
        suggest: () => '',
        make: title => service.createList({ title })
      };
      const file = {
        drawing: 'table',
        name: 'From CSV or Excel',
        about: 'Bring in the rows of a file.',
        run: () => {
          box.close();
          void importFile();
        }
      };
      const copy = {
        id: 'copy',
        drawing: 'duplicate',
        name: 'From one of your lists',
        about: 'The same columns and views, without the items.',
        columns: () => copied().columns.map(column => column.name),
        suggest: () => `${copied().title} copy`.slice(0, 100),
        make: title => service.copyList(copied(), title)
      };
      const ready = templates.all.map(template => ({
        id: template.id,
        picture: template.id,
        name: template.name,
        about: template.about,
        examples: true,
        columns: () => template.columns.map(column => column.name),
        suggest: () => template.name,
        make: title => templates.build(service, template.id, { title, withExamples: tick.checked })
      }));
      const first = addCard(blank);
      const box = dialog({
        title: 'New list',
        content: [
          make('div', { className: 'lists-new-scroll' }, [
            make('div', { className: 'lists-new-cards' }, [first, addCard(file), ...(lists().length ? [addCard(copy)] : [])]),
            make('h3', { text: 'Ready-made lists' }),
            make('div', { className: 'lists-new-cards' }, ready.map(addCard))
          ]),
          make('div', { className: 'lists-new-row' }, [labelled('Name of the new list', name), ownRow]),
          tickRow,
          about
        ],
        action: 'Create list',
        onAction: () => {
          try {
            add(chosen.make(name.value));
            return undefined;
          } catch (error) {
            return error.message;
          }
        }
      });
      box.classList.add('lists-wide');
      pick(first, blank);
    }

    return Object.freeze({ open, importFile });
  }

  return Object.freeze({ create });
})();
