// The boxes for calculations, and the side pane for reminders.
window.BrightdeskListsPanes = (() => {
  'use strict';

  const RESULTS = [
    ['', 'Work it out for me'],
    ['number', 'Number'],
    ['currency', 'Currency'],
    ['date', 'Date'],
    ['yesno', 'Yes or No'],
    ['text', 'Text']
  ];
  const HELP = 'Choose a column to put it in. Use + - * / and functions such as IF, ROUND, SUM and TODAY. Put words in quotation marks.';

  function create({ frame, current, replace, pane }) {
    const { make, icon, dialog, showMessage } = frame;
    const service = window.BrightdeskListsService;
    const calc = window.BrightdeskListsCalc;
    const option = ([value, text]) => make('option', { value, text });

    /* ---------- calculations ---------- */
    // `own` is the column that is being changed. It cannot use itself.
    function calculation(own) {
      const formula = make('textarea', {
        rows: 3,
        placeholder: '[Price]*[Count]',
        value: own?.formula || '',
        spellcheck: false
      });
      formula.setAttribute('aria-label', 'Calculation');
      const result = make('select', { className: 'bd-select' }, RESULTS.map(option));
      result.setAttribute('aria-label', 'Kind of answer');
      result.value = own?.result || '';
      const names = make('div', { className: 'lists-formula-names' });
      const answer = make('p', { className: 'lists-formula-answer' });
      answer.setAttribute('role', 'status');
      const others = () => (current()?.columns || []).filter(column => column.id !== own?.id && !['picture', 'lookup'].includes(column.type));

      function tryOut() {
        answer.classList.remove('is-wrong');
        answer.textContent = '';
        if (!formula.value.trim()) return;
        try {
          const columns = others();
          const kind = result.value || calc.guess(formula.value, columns);
          const [item] = current().items;
          if (!item) {
            calc.check(formula.value, columns);
            answer.textContent = 'This calculation works.';
            return;
          }
          const value = calc.run({ formula: formula.value, result: kind }, item.values, columns, new Date().toLocaleDateString('en-CA'));
          const name = item.values[current().columns[0].id];
          const currency = columns.find(column => column.currency)?.currency;
          answer.textContent = `For ${name}: ${service.show({ type: kind, currency }, value) || 'empty'}`;
        } catch (error) {
          answer.classList.add('is-wrong');
          answer.textContent = error.message;
        }
      }
      function drawNames() {
        names.replaceChildren(
          ...others().map(column => {
            const button = make('button', {
              type: 'button',
              text: column.name,
              title: `Put ${column.name} in the calculation`
            });
            button.addEventListener('click', () => {
              formula.setRangeText(`[${column.name}]`, formula.selectionStart, formula.selectionEnd, 'end');
              formula.focus();
              tryOut();
            });
            return button;
          })
        );
      }
      formula.addEventListener('input', tryOut);
      result.addEventListener('change', tryOut);
      drawNames();
      tryOut();
      return {
        part: make('div', { className: 'lists-formula' }, [
          formula,
          names,
          make('small', { text: HELP }),
          make('label', {}, ['Show the answer as', result]),
          answer
        ]),
        read: () => ({ formula: formula.value, result: result.value }),
        refresh: () => {
          drawNames();
          tryOut();
        },
        clear: () => {
          formula.value = result.value = '';
          tryOut();
        }
      };
    }
    function changeCalculation(column) {
      const boxes = calculation(column);
      dialog({
        title: `Calculation for ${column.name}`,
        content: [boxes.part],
        action: 'Save',
        onAction: () => {
          try {
            const given = boxes.read();
            replace(
              service.changeFormula(current(), column.id, {
                ...given,
                currency: given.result === 'currency' ? column.currency : undefined
              })
            );
            return undefined;
          } catch (error) {
            return error.message;
          }
        }
      });
    }

    /* ---------- reminders ---------- */
    const reminderPart = make('div', { className: 'lists-look' });
    const isDate = column => service.kindOf(column) === 'date';
    function drawReminders() {
      const dates = current().columns.filter(isDate);
      const rules = current().reminders || [];
      const keep = (next, again) => {
        try {
          replace(service.setReminders(current(), next));
        } catch (error) {
          showMessage(error.message);
        }
        if (again) drawReminders();
      };
      const swap = (at, patch) => (current().reminders || []).map((rule, place) => (place === at ? { ...rule, ...patch } : rule));
      const blocks = rules.map((rule, at) => {
        const column = make(
          'select',
          {},
          dates.map(item => option([item.id, item.name]))
        );
        column.value = rule.column;
        column.setAttribute('aria-label', `Date of reminder ${at + 1}`);
        column.addEventListener('change', () => keep(swap(at, { column: column.value })));
        const before = make('input', {
          type: 'number',
          min: 0,
          max: 365,
          step: 1,
          value: rule.before,
          required: true
        });
        before.addEventListener('change', () => (before.reportValidity() ? keep(swap(at, { before: before.value })) : undefined));
        const time = make('input', {
          type: 'time',
          value: rule.time,
          required: true
        });
        time.addEventListener('change', () => (time.reportValidity() ? keep(swap(at, { time: time.value })) : undefined));
        const cross = make('button', { type: 'button', className: 'lists-x', title: 'Remove' }, [icon('close', 15)]);
        cross.setAttribute('aria-label', `Remove reminder ${at + 1}`);
        cross.addEventListener('click', () =>
          keep(
            (current().reminders || []).filter((_, place) => place !== at),
            true
          )
        );
        return make('div', { className: 'lists-test' }, [column, make('label', {}, ['Days before', before]), make('label', {}, ['At', time]), cross]);
      });
      const add = make('button', {
        type: 'button',
        className: 'secondary',
        text: 'Add a reminder'
      });
      add.addEventListener('click', () => keep([...(current().reminders || []), { column: dates[0].id, before: 1, time: '09:00' }], true));
      reminderPart.replaceChildren(
        ...(blocks.length
          ? blocks
          : [
              make('p', {
                text: 'Get a message on this computer before a date in this list.'
              })
            ]),
        ...(dates.length
          ? [add]
          : [
              make('p', {
                text: 'A reminder needs a Date column. Add one with Add column.'
              })
            ]),
        make('p', {
          text: 'Reminders come while Brightdesk Lists is open. One that was missed comes the next time you open it. Items that are done, paid or closed are left out.'
        })
      );
    }
    pane.add('reminders', reminderPart);

    return Object.freeze({
      calculation,
      changeCalculation,
      showReminders() {
        if (pane.isOpen('reminders')) return pane.hide();
        drawReminders();
        return pane.show('reminders', 'Reminders');
      },
      refresh() {
        if (current() && pane.isOpen('reminders') && !reminderPart.contains(document.activeElement)) drawReminders();
      }
    });
  }

  return Object.freeze({ create });
})();
