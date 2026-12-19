// One box for each kind of column: how it is filled in, read back and shown.
window.BrightdeskListsFields = (() => {
  'use strict';

  const service = window.BrightdeskListsService;
  let number = 0;

  function choices(column, value) {
    const box = document.createElement('select');
    const options = column.required ? column.options : ['', ...column.options];
    for (const text of options) {
      const option = document.createElement('option');
      option.value = text;
      option.textContent = text || 'None';
      box.append(option);
    }
    // A new item starts with the first choice, so it can be saved straight away.
    box.value = value === undefined ? column.options[0] : value;
    return box;
  }
  // Names that are already in the list are offered again.
  function people(column, list) {
    const names = document.createElement('datalist');
    names.id = `lists-people-${++number}`;
    const known = new Set(list.items.map(item => item.values[column.id]).filter(Boolean));
    for (const name of [...known].sort((a, b) => a.localeCompare(b))) {
      const option = document.createElement('option');
      option.value = name;
      names.append(option);
    }
    return names;
  }

  // The picture is kept as words in a box that is not seen. The button next to it chooses another one.
  function picture(value) {
    const frame = window.BrightdeskFrame;
    const pictures = window.BrightdeskListsPictures;
    const kept = document.createElement('input');
    kept.type = 'hidden';
    kept.value = value ? JSON.stringify(value) : '';
    const part = frame.make('span', { className: 'lists-picture-box' });
    const set = next => {
      kept.value = next ? JSON.stringify(next) : '';
      draw();
      kept.dispatchEvent(new Event('change'));
    };
    const button = (text, action) => {
      const made = frame.make('button', { type: 'button', className: 'secondary', text });
      made.addEventListener('click', event => {
        event.preventDefault();
        action();
      });
      return made;
    };
    const choose = frame.make('input', { type: 'file', accept: 'image/png,image/jpeg,image/gif,image/webp', hidden: true });
    choose.addEventListener('change', async () => {
      if (!choose.files[0]) return;
      try {
        set(await pictures.keep(choose.files[0]));
      } catch (error) {
        frame.showMessage(error.message);
      }
    });
    function draw() {
      const now = kept.value ? JSON.parse(kept.value) : null;
      const shown = now && frame.make('button', { type: 'button', className: 'lists-picture-open', title: 'Show larger' }, [pictures.draw(now, 96, 72)]);
      shown?.addEventListener('click', event => {
        event.preventDefault();
        void pictures.open(frame, now);
      });
      part.replaceChildren(
        ...(now ? [shown] : []),
        button(now ? 'Change picture' : 'Choose picture', () => choose.click()),
        ...(now ? [button('Remove', () => set(''))] : []),
        choose
      );
    }
    draw();
    return [kept, part];
  }

  // Gives the box and anything that has to stand next to it.
  function make(column, value, list) {
    if (column.type === 'choice') return [choices(column, value)];
    if (column.type === 'picture') return picture(value);
    if (column.type === 'calculated') {
      const answer = document.createElement('output');
      answer.textContent = value === undefined ? 'Worked out when you save' : service.show(column, value) || '–';
      return [answer];
    }
    if (column.type === 'memo') {
      const words = document.createElement('textarea');
      words.rows = 3;
      words.value = value ?? '';
      words.required = column.required === true;
      return [words];
    }
    const box = document.createElement('input');
    if (column.type === 'yesno') {
      box.type = 'checkbox';
      box.checked = value === true;
      return [box];
    }
    box.type = column.type === 'date' ? 'date' : service.isNumber(column) ? 'number' : 'text';
    if (box.type === 'number') box.step = 'any';
    box.value = value ?? '';
    if (column.required) box.required = true;
    if (!['person', 'location'].includes(column.type)) return [box];
    const names = people(column, list);
    box.setAttribute('list', names.id);
    box.autocomplete = 'off';
    return [box, names];
  }
  function read(box) {
    if (box.type === 'checkbox') return box.checked;
    return box.type === 'hidden' && box.value ? JSON.parse(box.value) : box.value;
  }

  const initials = name =>
    name
      .split(/\s+/)
      .filter(Boolean)
      .map(part => [...part][0].toUpperCase())
      .filter((_, index, all) => index === 0 || index === all.length - 1)
      .join('');

  // What a cell shows. Plain words come back as words, the rest as an element.
  function shown(column, value, { pill, readDate }) {
    const frame = window.BrightdeskFrame;
    const words = service.show(column, value);
    const kind = service.kindOf(column);
    if (kind === 'yesno') return value === true ? frame.make('span', { className: 'lists-yes', title: 'Yes' }, [frame.icon('check', 16), 'Yes']) : '';
    if (!words) return '';
    if (kind === 'choice') return pill(words, column.options);
    if (kind === 'date') return readDate(value);
    if (kind === 'picture') return window.BrightdeskListsPictures.draw(value, 44, 32);
    if (kind === 'location') return frame.make('span', { className: 'lists-place' }, [frame.icon('pin', 15), words]);
    if (column.type !== 'person') return words;
    const round = frame.make('i', { text: initials(words) });
    round.setAttribute('aria-hidden', 'true');
    return frame.make('span', { className: 'lists-person' }, [round, words]);
  }

  return Object.freeze({ make, read, shown });
})();
