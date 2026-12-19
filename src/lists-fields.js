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

  // Gives the box and anything that has to stand next to it.
  function make(column, value, list) {
    if (column.type === 'choice') return [choices(column, value)];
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
    if (column.type !== 'person') return [box];
    const names = people(column, list);
    box.setAttribute('list', names.id);
    box.autocomplete = 'off';
    return [box, names];
  }
  const read = box => (box.type === 'checkbox' ? box.checked : box.value);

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
    if (column.type === 'yesno') return value === true ? frame.make('span', { className: 'lists-yes', title: 'Yes' }, [frame.icon('check', 16), 'Yes']) : '';
    if (!words) return '';
    if (column.type === 'choice') return pill(words, column.options);
    if (column.type === 'date') return readDate(value);
    if (column.type !== 'person') return words;
    const round = frame.make('i', { text: initials(words) });
    round.setAttribute('aria-hidden', 'true');
    return frame.make('span', { className: 'lists-person' }, [round, words]);
  }

  return Object.freeze({ make, read, shown });
})();
