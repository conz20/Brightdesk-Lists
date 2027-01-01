// Working with many items: choosing them, folders, totals, earlier versions, the recycle bin, and columns that wait or check.
window.BrightdeskListsItems = (() => {
  'use strict';

  const service = window.BrightdeskListsService;
  const fields = window.BrightdeskListsFields;
  const look = window.BrightdeskListsLook;

  // Fields of columns that wait are only there while they are needed. A hidden field is never asked for.
  function watchForm(form, list) {
    showProblem(form, '');
    const boxOf = column => form.elements.namedItem(column.id);
    const waiting = list.columns.filter(column => column.when);
    if (!waiting.length) return;
    const refresh = () => {
      const values = Object.fromEntries(list.columns.map(column => [column.id, boxOf(column) ? fields.read(boxOf(column)) : '']));
      for (const column of waiting) {
        const box = boxOf(column);
        const isWanted = service.isWanted(list, column, values);
        box.disabled = !isWanted;
        box.closest('.lists-field').hidden = !isWanted;
      }
    };
    form.oninput = form.onchange = refresh;
    refresh();
  }

  // Says above the button of a form why it was not saved. Without words the earlier message goes away.
  function showProblem(form, words) {
    form.querySelector('.lists-problem')?.remove();
    if (!words) return;
    const note = document.createElement('p');
    note.className = 'lists-problem';
    note.setAttribute('role', 'alert');
    note.textContent = words;
    form.querySelector('[type="submit"], button:not([type="button"])').before(note);
    note.scrollIntoView({ block: 'nearest' });
  }

  // `docs` gives the place where lists and deleted lists are kept.
  function create({ frame, pane, current, replace, render, docs, lists, openList, readDate }) {
    const { make, icon, dialog, menu, ask, showMessage } = frame;
    const chosen = new Set();
    let from = '';
    const many = (count, word) => `${count.toLocaleString()} ${word}${count === 1 ? '' : 's'}`;
    const titleOf = (list, item) => item.values[list.columns[0].id] || 'Untitled';
    function attempt(action) {
      try {
        replace(action(current()));
      } catch (error) {
        return error.message;
      }
      return undefined;
    }
    const tell = problem => problem && showMessage(problem);
    const button = (caption, drawing, action, className = '') => {
      const part = make('button', { type: 'button', className }, [...(drawing ? [icon(drawing, 16)] : []), caption]);
      part.addEventListener('click', () => action(part));
      return part;
    };
    const selectOf = (label, choices, value) => {
      const box = make(
        'select',
        { className: 'bd-select' },
        choices.map(([id, text]) => make('option', { value: id, text }))
      );
      box.setAttribute('aria-label', label);
      box.value = value ?? choices[0]?.[0] ?? '';
      return box;
    };

    /* ---------- choosing items ---------- */
    // Only what can be seen stays chosen, so nothing is changed out of sight.
    function follow(list, items) {
      const ids = new Set(items.map(item => item.id));
      if (from !== list.id) chosen.clear();
      from = list.id;
      for (const id of chosen) if (!ids.has(id)) chosen.delete(id);
    }
    function tick(label, isOn, change) {
      const box = make('input', {
        type: 'checkbox',
        className: 'lists-choose',
        checked: isOn
      });
      box.setAttribute('aria-label', label);
      box.addEventListener('change', () => change(box.checked));
      box.addEventListener('dblclick', event => event.stopPropagation());
      return box;
    }
    function addTicks(table, list, items) {
      [...table.tBodies[0].querySelectorAll('tr:not(:has(.lists-no-records, .lists-group))')].forEach((row, index) => {
        const item = items[index];
        row.classList.toggle('is-chosen', chosen.has(item.id));
        const box = tick(`Choose ${titleOf(list, item)}`, chosen.has(item.id), isOn => {
          if (isOn) chosen.add(item.id);
          else chosen.delete(item.id);
          row.classList.toggle('is-chosen', isOn);
          drawBar(list, items);
          all.checked = chosen.size === items.length;
          all.indeterminate = chosen.size > 0 && !all.checked;
        });
        row.cells[0].prepend(box);
      });
      const all = tick('Choose every item on show', items.length > 0 && chosen.size === items.length, isOn => {
        chosen.clear();
        if (isOn) items.forEach(item => chosen.add(item.id));
        render();
      });
      all.indeterminate = chosen.size > 0 && chosen.size < items.length;
      table.tHead.rows[0].cells[0].prepend(all);
    }
    const bar = make('div', { className: 'lists-chosen', hidden: true });
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Chosen items');
    function drawBar(list) {
      bar.hidden = !chosen.size;
      if (bar.hidden) return;
      const count = make('b', { text: `${many(chosen.size, 'item')} chosen` });
      count.setAttribute('role', 'status');
      bar.replaceChildren(
        count,
        button('Change…', 'rename', changeChosen),
        button('Move to folder…', 'folder', moveChosen),
        button('Delete', 'trash', deleteChosen),
        button('Choose none', 'close', () => {
          chosen.clear();
          render();
        })
      );
      bar.dataset.list = list.id;
    }
    function deleteChosen() {
      if (!chosen.size) return showMessage('Choose some items first');
      const count = chosen.size;
      tell(attempt(list => service.deleteItems(list, [...chosen])));
      return showMessage(`${many(count, 'item')} moved to the recycle bin`);
    }
    function changeChosen() {
      if (!chosen.size) {
        showMessage('Choose some items first');
        return;
      }
      const list = current();
      const columns = list.columns.filter((column, index) => index > 0 && !['calculated', 'picture'].includes(column.type));
      if (!columns.length) {
        showMessage('This list has no columns that can be changed together');
        return;
      }
      const boxes = new Map();
      const rows = columns.map(column => {
        const use = make('input', { type: 'checkbox' });
        use.setAttribute('aria-label', `Change ${column.name}`);
        const parts = fields.make({ ...column, required: false }, column.type === 'yesno' ? false : '', list);
        const [box] = parts;
        box.setAttribute('aria-label', column.name);
        for (const event of ['input', 'change']) box.addEventListener(event, () => (use.checked = true));
        boxes.set(column, { use, box });
        return make('div', { className: 'lists-change-row' }, [make('label', {}, [use, column.name]), make('span', {}, parts)]);
      });
      const box = dialog({
        title: `Change ${many(chosen.size, 'item')}`,
        content: [
          make('p', {
            text: 'Tick what you want to change. An empty box empties that column.'
          }),
          make('div', { className: 'lists-change' }, rows)
        ],
        action: 'Change',
        onAction: () => {
          const values = {};
          for (const [column, part] of boxes) if (part.use.checked) values[column.id] = fields.read(part.box);
          if (!Object.keys(values).length) return 'Tick at least one column.';
          const count = chosen.size;
          const problem = attempt(now => service.updateItems(now, [...chosen], values));
          if (!problem) showMessage(`${many(count, 'item')} changed`);
          return problem;
        }
      });
      box.classList.add('lists-change-box');
    }

    /* ---------- the right-click menu of a row ---------- */
    // A right-clicked item that is not chosen becomes the only chosen one, so the menu always acts on what is ticked.
    function rowMenu(event, list, item) {
      event.preventDefault();
      if (!chosen.has(item.id)) {
        chosen.clear();
        chosen.add(item.id);
        render();
      }
      const point = { getBoundingClientRect: () => ({ left: event.clientX, bottom: event.clientY }) };
      const choices = [];
      if (chosen.size === 1) choices.push({ caption: 'Open', pick: () => openItem(item) });
      choices.push({ caption: 'Change…', pick: changeChosen });
      if (look.hasFolders(list)) choices.push({ caption: 'Move to folder…', pick: moveChosen });
      choices.push({ caption: 'Delete', pick: deleteChosen });
      return menu(point, titleOf(list, item), choices, 'lists-row-menu');
    }

    /* ---------- folders ---------- */
    const strip = make('nav', { className: 'lists-folders', hidden: true });
    strip.setAttribute('aria-label', 'Folders');
    function folderChoices(list) {
      const walk = (parent, depth) =>
        (list.folders || [])
          .filter(folder => folder.parent === parent)
          .sort((one, two) => one.name.localeCompare(two.name, undefined, { numeric: true }))
          .flatMap(folder => [[folder.id, `${'\u2003'.repeat(depth)}${folder.name}`], ...walk(folder.id, depth + 1)]);
      return [['', 'Top of the list'], ...walk('', 1)];
    }
    function moveChosen() {
      if (!chosen.size) {
        showMessage('Choose some items first');
        return;
      }
      const list = current();
      if (!list.folders?.length) {
        void newFolder(true);
        return;
      }
      const where = selectOf('Folder', folderChoices(list), look.now.folder);
      dialog({
        title: `Move ${many(chosen.size, 'item')}`,
        content: [make('label', {}, ['To', where])],
        action: 'Move',
        onAction: () => attempt(now => service.moveItems(now, [...chosen], where.value))
      });
    }
    async function newFolder(isForChosen = false) {
      const ids = isForChosen ? [...chosen] : [];
      const name = await ask(isForChosen ? 'Name of the new folder for these items' : 'Name of the new folder', '', { action: 'Make folder' });
      if (name === null) return;
      const id = crypto.randomUUID();
      tell(
        attempt(list => {
          const next = service.addFolder(list, name, look.now.folder, { id });
          return ids.length ? service.moveItems(next, ids, id) : next;
        })
      );
    }
    const goTo = id => {
      look.now.folder = id;
      render();
    };
    const DRAG = 'application/x-brightdesk-item';
    // Items can be dropped on a folder, or on a step of the path above it.
    function takeItems(part, id) {
      part.addEventListener('dragover', event => {
        if (!event.dataTransfer.types.includes(DRAG)) return;
        event.preventDefault();
        part.classList.add('is-over');
      });
      part.addEventListener('dragleave', () => part.classList.remove('is-over'));
      part.addEventListener('drop', event => {
        event.preventDefault();
        const one = event.dataTransfer.getData(DRAG);
        tell(attempt(list => service.moveItems(list, chosen.has(one) ? [...chosen] : [one], id)));
      });
      return part;
    }
    function drawFolders(list) {
      const isHere = look.hasFolders(list);
      strip.hidden = !isHere;
      if (!isHere) return;
      const at = look.now.folder;
      const path = service.folderPath(list, at);
      const steps = path.length
        ? [
            takeItems(
              button(list.title, 'home', () => goTo('')),
              ''
            ),
            ...path.flatMap((folder, index) => {
              const isLast = index === path.length - 1;
              const step = takeItems(
                button(folder.name, '', () => goTo(folder.id)),
                folder.id
              );
              if (isLast) step.setAttribute('aria-current', 'page');
              return [make('span', { text: '›' }), step];
            })
          ]
        : [];
      const inside = (list.folders || [])
        .filter(folder => folder.parent === at)
        .sort((one, two) => one.name.localeCompare(two.name, undefined, { numeric: true }))
        .map(folder => {
          const open = button(folder.name, 'folder', () => goTo(folder.id), 'lists-folder');
          open.append(make('small', { text: String(service.countIn(list, folder.id)) }));
          open.title = `Open ${folder.name}`;
          const more = button('', 'down', self => folderMenu(self, folder), 'lists-folder-more');
          more.setAttribute('aria-label', `More for ${folder.name}`);
          return takeItems(make('span', { className: 'lists-folder-pair' }, [open, more]), folder.id);
        });
      strip.replaceChildren(
        ...(steps.length ? [make('div', { className: 'lists-path' }, steps)] : []),
        ...inside,
        button('New folder', 'plus', () => void newFolder(), 'lists-folder-new')
      );
    }
    function folderMenu(part, folder) {
      menu(part, folder.name, [
        { caption: 'Open', pick: () => goTo(folder.id) },
        {
          caption: 'Rename…',
          pick: async () => {
            const name = await ask('Name of the folder', folder.name);
            if (name !== null) tell(attempt(list => service.renameFolder(list, folder.id, name)));
          }
        },
        {
          caption: 'Delete the folder, keep what is in it',
          pick: () => tell(attempt(list => service.deleteFolder(list, folder.id)))
        }
      ]);
    }

    /* ---------- totals ---------- */
    function totalText(column, items) {
      const value = service.totalOf(column, items);
      if (value === '') return '–';
      const kind = service.kindOf(column);
      if (['count', 'yes'].includes(column.total)) return value.toLocaleString();
      return kind === 'date' ? readDate(value) : service.show(column, value);
    }
    const SHORT = {
      count: 'Filled in',
      sum: 'Sum',
      average: 'Average',
      least: 'Smallest',
      most: 'Largest',
      yes: 'Yes'
    };
    const captionOf = column => (service.kindOf(column) === 'date' ? { ...SHORT, least: 'Earliest', most: 'Latest' } : SHORT)[column.total];
    function totalsRow(columns, items) {
      return columns.some(column => column.total) ? columns.map(column => (column.total ? `${captionOf(column)}: ${totalText(column, items)}` : '')) : null;
    }
    function drawTotals(table, columns, items) {
      if (!totalsRow(columns, items)) return;
      const cells = columns.map(column => {
        const cell = make('td', {}, column.total ? [make('small', { text: captionOf(column) }), totalText(column, items)] : []);
        cell.classList.toggle('is-number', service.isNumber(column));
        return cell;
      });
      table.append(make('tfoot', {}, [make('tr', {}, [...cells, make('td')])]));
    }

    /* ---------- more choices in the menu of a column ---------- */
    function chooseTotal(column) {
      const pick = selectOf('Total', [['', 'No total'], ...Object.entries(service.totalsFor(column))], column.total || '');
      dialog({
        title: `Total under ${column.name}`,
        content: [
          make('label', {}, ['Show', pick]),
          make('small', {
            text: 'It counts the items on show, so filters and folders change it.'
          })
        ],
        action: 'Save',
        onAction: () => attempt(list => service.setTotal(list, column.id, pick.value))
      });
    }
    function chooseWhen(column) {
      const list = current();
      const others = list.columns.filter(other => other.id !== column.id && other.type !== 'picture');
      const start = column.when || { column: others[0].id, is: '', value: '' };
      const which = selectOf(
        'Column to look at',
        others.map(other => [other.id, other.name]),
        start.column
      );
      const row = make('div', { className: 'lists-when' });
      let test = null;
      let value = null;
      const chosenColumn = () => others.find(other => other.id === which.value);
      function drawValue(text = '') {
        const other = chosenColumn();
        value = null;
        if (service.needsValue(test.value)) {
          const kind = service.kindOf(other);
          const isPlain = ['person', 'location', 'memo', 'lookup'].includes(kind);
          [value] = fields.make({ ...other, required: false, type: isPlain ? 'text' : kind }, text, list);
          value.setAttribute('aria-label', 'Value');
        }
        row.replaceChildren(test, ...(value ? [value] : []));
      }
      function drawTest(is, text) {
        const tests = Object.entries(service.testsFor(chosenColumn()));
        test = selectOf('Test', tests, tests.some(([id]) => id === is) ? is : tests[0][0]);
        test.addEventListener('change', () => drawValue());
        drawValue(text);
      }
      which.addEventListener('change', () => drawTest('', ''));
      drawTest(start.is, start.value);
      const always = make('input', { type: 'checkbox', checked: !column.when });
      const parts = make('div', { className: 'lists-when-parts' }, [make('label', {}, ['Only when', which]), row]);
      const refresh = () => (parts.hidden = always.checked);
      always.addEventListener('change', refresh);
      refresh();
      dialog({
        title: `When to ask for ${column.name}`,
        content: [
          make('label', { className: 'lists-new-tick' }, [always, 'Always']),
          parts,
          make('small', {
            text: 'While it is not needed, the box is left out when an item is filled in. What was filled in before is kept.'
          })
        ],
        action: 'Save',
        onAction: () =>
          attempt(now =>
            service.setWhen(
              now,
              column.id,
              always.checked
                ? null
                : {
                    column: which.value,
                    is: test.value,
                    value: value ? fields.read(value) : ''
                  }
            )
          )
      });
    }
    function chooseCheck(column) {
      const formula = make('textarea', {
        rows: 2,
        value: column.check?.formula || '',
        placeholder: `[${column.name}]>0`,
        spellcheck: false
      });
      const message = make('input', {
        type: 'text',
        maxLength: 300,
        value: column.check?.message || '',
        placeholder: 'What people read when it does not fit'
      });
      const names = make(
        'div',
        { className: 'lists-formula-names' },
        current()
          .columns.filter(other => !['picture', 'lookup'].includes(other.type))
          .map(other =>
            button(other.name, '', () => {
              formula.setRangeText(`[${other.name}]`, formula.selectionStart, formula.selectionEnd, 'end');
              formula.focus();
            })
          )
      );
      dialog({
        title: `Check for ${column.name}`,
        content: [
          make('div', { className: 'lists-formula' }, [
            make('label', {}, ['This has to be true', formula]),
            names,
            make('label', {}, ['Message', message]),
            make('small', {
              text: 'Examples: [Price]>=[Cost], or LEN([Code])=6. An empty box is not checked. Items that are there already are checked the next time they are changed. Leave the check empty to take it away.'
            })
          ])
        ],
        action: 'Save',
        onAction: () =>
          attempt(list =>
            service.setCheck(list, column.id, {
              formula: formula.value,
              message: message.value
            })
          )
      });
    }
    const columnChoices = column => {
      const isFirst = column.id === current().columns[0].id;
      return [
        {
          caption: column.total ? `Total: ${captionOf(column)}…` : 'Total under this column…',
          current: Boolean(column.total),
          pick: () => chooseTotal(column)
        },
        ...(isFirst
          ? []
          : [
              {
                caption: column.when ? 'Only asked for sometimes…' : 'Ask only when needed…',
                current: Boolean(column.when),
                pick: () => chooseWhen(column)
              }
            ]),
        ...(['calculated', 'picture', 'lookup'].includes(column.type)
          ? []
          : [
              {
                caption: 'Check what is filled in…',
                current: Boolean(column.check),
                pick: () => chooseCheck(column)
              }
            ])
      ];
    };

    /* ---------- the boxes for a new lookup column ---------- */
    function lookupBoxes() {
      const which = selectOf('List to look in', []);
      const shown = selectOf('Column to show', []);
      const part = make('div', { className: 'lists-formula', hidden: true }, [
        make('label', {}, ['List to look in', which]),
        make('label', {}, ['Column to show', shown]),
        make('small', {
          text: 'Choose an item of another list in this column. When that item changes, this follows.'
        })
      ]);
      const fill = (box, choices) => box.replaceChildren(...choices.map(([value, text]) => make('option', { value, text })));
      const drawShown = () => {
        const list = lists().find(other => other.id === which.value);
        fill(
          shown,
          (list?.columns || []).filter(column => !['picture', 'lookup'].includes(column.type)).map(column => [column.id, column.name])
        );
      };
      which.addEventListener('change', drawShown);
      return {
        part,
        refresh(isOpen) {
          part.hidden = !isOpen;
          const before = which.value;
          fill(
            which,
            lists()
              .filter(list => list.id !== current()?.id)
              .map(list => [list.id, list.title])
          );
          if ([...which.options].some(option => option.value === before)) which.value = before;
          drawShown();
        },
        read: () => ({ from: { list: which.value, column: shown.value } })
      };
    }

    /* ---------- earlier versions ---------- */
    function versions(record) {
      const list = current();
      const words = (column, value) => {
        if (value === '' || value === undefined) return 'empty';
        return service.kindOf(column) === 'date' ? readDate(value) : service.show(column, value);
      };
      const when = at =>
        new Date(at).toLocaleString(undefined, {
          dateStyle: 'medium',
          timeStyle: 'short'
        });
      // What a column held just after a change is what the next change of it replaced, or what is there now.
      const after = (index, id) => record.history.slice(index + 1).find(entry => Object.hasOwn(entry.was, id))?.was[id] ?? record.values[id];
      const rows = (record.history || [])
        .map((entry, index) => {
          const lines = Object.entries(entry.was).flatMap(([id, value]) => {
            const column = list.columns.find(other => other.id === id);
            return column
              ? [
                  make('p', {
                    text: `${column.name}: ${words(column, value)} → ${words(column, after(index, id))}`
                  })
                ]
              : [];
          });
          const back = button('Go back to before this', 'undo', () => {
            tell(attempt(now => service.restoreVersion(now, record.id, index)));
            const form = document.getElementById('lists-record-form');
            const found = current().items.find(item => item.id === record.id);
            if (found && !form.hidden) openItem(found);
          });
          back.className = 'secondary';
          return lines.length ? make('div', { className: 'lists-comment' }, [make('small', { text: when(entry.at) }), ...lines, back]) : null;
        })
        .filter(Boolean)
        .reverse();
      return make('details', { className: 'lists-versions' }, [
        make('summary', {
          text: `Earlier versions${rows.length ? ` (${rows.length})` : ''}`
        }),
        make('small', {
          text: `Added ${when(record.createdAt)}. The last 25 changes are kept.`
        }),
        ...rows
      ]);
    }
    let openItem = () => {};

    /* ---------- the recycle bin ---------- */
    const binPart = make('div', { className: 'lists-look' });
    pane.add('bin', binPart);
    const opener = button('', 'trash', () => toggleBin(), 'lists-bin');
    const deletedLists = () => docs().listBin || [];
    const countBin = () => deletedLists().length + lists().reduce((sum, list) => sum + (list.bin || []).length, 0);
    function line(title, about, restore, remove) {
      const back = button('Restore', 'undo', restore);
      back.className = 'secondary';
      const cross = button('', 'close', remove, 'lists-x');
      cross.title = 'Delete for good';
      cross.setAttribute('aria-label', `Delete ${title} for good`);
      return make('div', { className: 'lists-bin-line' }, [make('span', {}, [make('b', { text: title }), make('small', { text: about })]), back, cross]);
    }
    const daysLeft = at => {
      const days = Math.max(1, 30 - Math.floor((Date.now() - new Date(at)) / 86400000));
      return `${many(days, 'day')} left`;
    };
    // Changes something in a list that may not be the open one.
    function changeList(id, action) {
      const all = lists();
      const at = all.findIndex(list => list.id === id);
      if (at >= 0) all[at] = action(all[at]);
      replace(current() || all[0]);
      drawBin();
    }
    function setLists(next) {
      docs().listBin = next;
      if (current()) replace(current());
      else {
        frame.changed();
        render();
      }
      drawBin();
    }
    function drawBin() {
      const gone = deletedLists().map(({ list, at }) =>
        line(
          list.title,
          `${many(list.items.length, 'item')} · ${daysLeft(at)}`,
          () => {
            docs().listBin = deletedLists().filter(entry => entry.list.id !== list.id);
            lists().push(list);
            openList(list.id);
            frame.changed();
            drawBin();
          },
          () => window.confirm(`Delete the list “${list.title}” for good?`) && setLists(deletedLists().filter(entry => entry.list.id !== list.id))
        )
      );
      const blocks = lists()
        .filter(list => list.bin?.length)
        .flatMap(list => [
          make('h3', { text: `From ${list.title}` }),
          ...[...list.bin].reverse().map(({ item, at }) =>
            line(
              titleOf(list, item),
              daysLeft(at),
              () => changeList(list.id, now => service.restoreItems(now, [item.id])),
              () => changeList(list.id, now => service.clearBin(now, [item.id]))
            )
          )
        ]);
      const empty = button('Empty the recycle bin', 'trash', () => {
        if (!window.confirm('Delete everything in the recycle bin for good?')) return;
        const all = lists();
        all.forEach((list, at) => {
          if (list.bin?.length) all[at] = service.clearBin(list, null);
        });
        setLists([]);
      });
      empty.className = 'secondary';
      const isEmpty = !gone.length && !blocks.length;
      binPart.replaceChildren(
        make('p', {
          text: isEmpty ? 'The recycle bin is empty. Deleted items and lists wait here for 30 days.' : 'Deleted items and lists wait here for 30 days.'
        }),
        ...(gone.length ? [make('h3', { text: 'Lists' }), ...gone] : []),
        ...blocks,
        ...(isEmpty ? [] : [empty])
      );
    }
    function toggleBin() {
      if (pane.isOpen('bin')) return pane.hide();
      drawBin();
      return pane.show('bin', 'Recycle bin');
    }
    // What has waited for 30 days is let go when the window opens.
    function letGo() {
      docs().listBin = service.stillKept(docs().listBin);
      for (const list of lists()) if (list.bin) list.bin = service.stillKept(list.bin);
    }
    function drawOpener() {
      const count = countBin();
      opener.replaceChildren(icon('trash', 16), `Recycle bin${count ? ` (${count})` : ''}`);
      if (pane.isOpen('bin') && !binPart.contains(document.activeElement)) drawBin();
    }

    return Object.freeze({
      strip,
      bar,
      opener,
      letGo,
      versions,
      columnChoices,
      lookupBoxes,
      totalsRow,
      chosen: () => [...chosen],
      toggleBin,
      changeChosen,
      deleteChosen,
      rowMenu,
      newFolder,
      whenOpened(action) {
        openItem = action;
      },
      draw(list, items) {
        follow(list, items);
        drawFolders(list);
        drawBar(list);
        drawOpener();
      },
      drawTable(table, list, columns, items) {
        if (items.length) addTicks(table, list, items);
        if (items.length) drawTotals(table, columns, items);
        [...table.tBodies[0].rows].forEach((row, index) => {
          if (!items[index] || row.querySelector('.lists-cell, .lists-no-records')) return;
          row.draggable = look.hasFolders(list);
          row.addEventListener('dragstart', event => event.dataTransfer.setData(DRAG, items[index].id));
          row.addEventListener('contextmenu', event => rowMenu(event, list, items[index]));
        });
      },
      drawNothing: () => {
        strip.hidden = bar.hidden = true;
        drawOpener();
      }
    });
  }

  return Object.freeze({ create, watchForm, showProblem });
})();
