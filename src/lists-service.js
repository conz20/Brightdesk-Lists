(function attachBrightdeskLists(root) {
  'use strict';

  const calc = typeof module !== 'undefined' && module.exports ? require('./lists-calc.js') : root.BrightdeskListsCalc;
  const statuses = ['Not started', 'In progress', 'Done'];
  const priorities = ['Low', 'Normal', 'High'];
  const types = new Set(['text', 'memo', 'date', 'choice', 'number', 'currency', 'yesno', 'person', 'location', 'picture', 'calculated']);
  const currencies = ['AUD', 'USD', 'EUR', 'GBP', 'NZD', 'CAD', 'JPY', 'CNY', 'INR', 'CHF', 'SEK', 'ZAR', 'BRL', 'MXN', 'SGD'];
  const results = ['number', 'currency', 'date', 'yesno', 'text'];
  const tones = ['red', 'amber', 'green', 'teal', 'blue', 'violet', 'pink', 'grey'];

  function stamp(value) {
    const date = value instanceof Date ? value : new Date(value || Date.now());
    if (Number.isNaN(date.getTime())) throw new Error('A valid date is required.');
    return date.toISOString();
  }
  function makeId(prefix) {
    if (root.crypto && typeof root.crypto.randomUUID === 'function') return root.crypto.randomUUID();
    return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }
  function requiredName(value, label) {
    const name = String(value ?? '').trim();
    if (!name) throw new Error(`A ${label} is required.`);
    if (name.length > 100) throw new Error(`${label[0].toUpperCase() + label.slice(1)} must be 100 characters or fewer.`);
    return name;
  }
  function dueDate(value) {
    if (value === undefined || value === null || value === '') return '';
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Enter a valid due date.');
    const parsed = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) throw new Error('Enter a valid due date.');
    return value;
  }
  function defaultColumns() {
    return [
      { id: 'title', name: 'Title', type: 'text', required: true, builtIn: true },
      { id: 'status', name: 'Status', type: 'choice', options: statuses.slice(), required: true, builtIn: true },
      { id: 'priority', name: 'Priority', type: 'choice', options: priorities.slice(), required: true, builtIn: true },
      { id: 'due-date', name: 'Due date', type: 'date', required: false, builtIn: true },
      { id: 'notes', name: 'Notes', type: 'text', required: false, builtIn: true }
    ];
  }
  function createList(input = {}, options = {}) {
    const now = stamp(options.now);
    return {
      id: options.id || makeId('list'),
      title: requiredName(input.title, 'list name'),
      description: String(input.description ?? ''),
      columns: defaultColumns(),
      items: [],
      createdAt: now,
      updatedAt: now
    };
  }
  function cloneList(list) {
    if (!list || typeof list !== 'object' || !list.id || !Array.isArray(list.columns) || !Array.isArray(list.items))
      throw new Error('A valid list is required.');
    return {
      ...list,
      columns: list.columns.map(column => ({ ...column, options: column.options ? column.options.slice() : undefined })),
      items: list.items.map(item => ({ ...item, values: { ...item.values } }))
    };
  }
  function touch(list, options = {}) {
    workOut(list, options.today);
    list.updatedAt = stamp(options.now);
    return list;
  }
  // Fills in the calculated columns of every item. It gives back whether anything changed.
  function workOut(list, today = todayHere()) {
    if (!list.columns.some(column => column.type === 'calculated')) return false;
    const steps = calc.inOrder(list.columns);
    let isChanged = false;
    for (const item of list.items) {
      const problems = {};
      for (const { column, run } of steps) {
        let value = '';
        try {
          value = run(item.values, today);
        } catch (error) {
          problems[column.id] = error.message;
        }
        isChanged ||= item.values[column.id] !== value;
        item.values[column.id] = value;
      }
      if (Object.keys(problems).length) item.problems = problems;
      else delete item.problems;
    }
    return isChanged;
  }
  function setFormula(list, column, input) {
    const others = list.columns.filter(other => other.id !== column.id);
    const formula = String(input.formula ?? '').trim();
    calc.check(formula, [...others, column]);
    column.formula = formula;
    column.result = results.includes(input.result) ? input.result : calc.guess(formula, others.length === list.columns.length ? others : list.columns);
    delete column.currency;
    if (column.result === 'currency') {
      const names = calc.namesIn(formula);
      const money = others.find(other => other.currency && names.includes(other.name.toLocaleLowerCase()));
      column.currency = currencies.includes(input.currency) ? input.currency : money?.currency || currencies[0];
    }
  }
  function changeFormula(list, columnId, input, options = {}) {
    const next = cloneList(list);
    const column = next.columns.find(item => item.id === columnId && item.type === 'calculated');
    if (!column) throw new Error('Column not found.');
    setFormula(next, column, input);
    return touch(next, options);
  }
  function renameList(list, title, options = {}) {
    const next = cloneList(list);
    next.title = requiredName(title, 'list name');
    return touch(next, options);
  }
  function addColumn(list, input = {}, options = {}) {
    const next = cloneList(list);
    const name = requiredName(input.name, 'column name');
    if (next.columns.some(column => column.name.toLocaleLowerCase() === name.toLocaleLowerCase())) throw new Error('A column with that name already exists.');
    const type = input.type || 'text';
    if (!types.has(type)) throw new Error('Choose a supported column type.');
    const column = { id: options.id || makeId('column'), name, type, required: input.required === true && type !== 'calculated', builtIn: false };
    if (type === 'calculated') setFormula(next, column, input);
    if (type === 'choice') {
      const choices = Array.isArray(input.options) ? input.options.map(value => String(value).trim()).filter(Boolean) : [];
      if (!choices.length || choices.length > 30) throw new Error('A choice column needs between 1 and 30 options.');
      column.options = [...new Set(choices)];
    }
    if (type === 'currency') column.currency = currencies.includes(input.currency) ? input.currency : currencies[0];
    next.columns.push(column);
    return touch(next, options);
  }
  function renameColumn(list, columnId, name, options = {}) {
    const next = cloneList(list);
    const column = next.columns.find(item => item.id === columnId);
    if (!column) throw new Error('Column not found.');
    const nextName = requiredName(name, 'column name');
    if (next.columns.some(item => item.id !== columnId && item.name.toLocaleLowerCase() === nextName.toLocaleLowerCase()))
      throw new Error('A column with that name already exists.');
    for (const other of next.columns) if (other.type === 'calculated') other.formula = calc.rename(other.formula, column.name, nextName);
    column.name = nextName;
    return touch(next, options);
  }
  function deleteColumn(list, columnId, options = {}) {
    const next = cloneList(list);
    const column = next.columns.find(item => item.id === columnId);
    if (!column) throw new Error('Column not found.');
    if (column.builtIn) throw new Error('Built-in columns cannot be deleted.');
    const user = next.columns.find(other => other.type === 'calculated' && calc.namesIn(other.formula).includes(column.name.toLocaleLowerCase()));
    if (user) throw new Error(`${user.name} uses this column. Change or delete ${user.name} first.`);
    next.columns = next.columns.filter(item => item.id !== columnId);
    next.items.forEach(item => {
      delete item.values[columnId];
    });
    const without = tests => (tests || []).filter(rule => rule.column !== columnId);
    if (next.rules) next.rules = without(next.rules);
    if (next.reminders) next.reminders = without(next.reminders);
    if (next.views)
      next.views = next.views.map(view => ({
        ...view,
        filters: without(view.filters),
        hidden: view.hidden.filter(id => id !== columnId),
        sort: view.sort?.column === columnId ? null : view.sort,
        group: view.group === columnId ? '' : view.group
      }));
    return touch(next, options);
  }
  function normalizeValues(list, input = {}, previous = {}) {
    const supplied = input.values && typeof input.values === 'object' ? input.values : {};
    const values = { ...previous };
    for (const column of list.columns) {
      if (column.type === 'calculated' || !Object.prototype.hasOwnProperty.call(supplied, column.id)) continue;
      let value = supplied[column.id];
      if (column.type === 'date') value = dueDate(value);
      else if (isNumber(column)) value = numberOf(column, value);
      else if (column.type === 'yesno') value = value === true || value === 'true';
      else if (column.type === 'picture') value = pictureOf(column, value);
      else value = String(value ?? '').trim();
      if (column.id === 'title' && !value) throw new Error('A record title is required.');
      if (column.id === 'status' && value && !statuses.includes(value)) throw new Error('Choose a supported status.');
      if (column.id === 'priority' && value && !priorities.includes(value)) throw new Error('Choose a supported priority.');
      if (column.type === 'choice' && value && !column.options.includes(value)) throw new Error(`Choose a valid value for ${column.name}.`);
      if (column.required && value === '') throw new Error(`${column.name} is required.`);
      values[column.id] = value;
    }
    if (!Object.prototype.hasOwnProperty.call(values, 'title') || !String(values.title || '').trim()) throw new Error('A record title is required.');
    for (const column of list.columns)
      if (!Object.prototype.hasOwnProperty.call(values, column.id))
        values[column.id] = column.id === 'status' ? 'Not started' : column.id === 'priority' ? 'Normal' : column.type === 'yesno' ? false : '';
    return values;
  }
  function addItem(list, input = {}, options = {}) {
    const next = cloneList(list);
    const now = stamp(options.now);
    next.items.push({ id: options.id || makeId('record'), values: normalizeValues(next, input), createdAt: now, updatedAt: now });
    return touch(next, { now });
  }
  // Many items at once. The list is copied only one time.
  function addItems(list, inputs, options = {}) {
    const next = cloneList(list);
    const now = stamp(options.now);
    for (const input of inputs) next.items.push({ id: makeId('record'), values: normalizeValues(next, input), createdAt: now, updatedAt: now });
    return touch(next, { ...options, now });
  }
  function updateItem(list, itemId, patch = {}, options = {}) {
    const next = cloneList(list);
    const item = next.items.find(record => record.id === itemId);
    if (!item) throw new Error('Record not found.');
    item.values = normalizeValues(next, patch, item.values);
    item.updatedAt = stamp(options.now);
    return touch(next, options);
  }
  function deleteItem(list, itemId, options = {}) {
    const next = cloneList(list);
    next.items = next.items.filter(item => item.id !== itemId);
    return touch(next, options);
  }
  function searchFields(list, item) {
    return [
      ...list.columns.filter(column => kindOf(column) !== 'yesno').map(column => show(column, item.values[column.id])),
      ...(item.comments || []).map(comment => comment.text),
      ...(item.files || []).map(file => file.name)
    ];
  }
  function filterItems(list, options = {}, matchedItemIds) {
    const query = String(options.query || '')
      .trim()
      .toLocaleLowerCase();
    const status = options.status || '';
    const matched = Array.isArray(matchedItemIds) ? new Set(matchedItemIds) : null;
    return list.items.filter(item => {
      if (status && item.values.status !== status) return false;
      if (!query) return true;
      if (matched) return matched.has(item.id);
      return searchFields(list, item).some(text => text.toLocaleLowerCase().includes(query));
    });
  }
  function sortItems(items, columnId, direction = 'asc') {
    const sign = direction === 'desc' ? -1 : 1;
    const priorityOrder = { low: 0, normal: 1, high: 2 };
    return items.slice().sort((a, b) => {
      const [left, right] = [a, b].map(item => item.values[columnId]?.name ?? item.values[columnId]);
      // Empty boxes stay at the end whichever way the rest goes.
      if (isBlank(left) || isBlank(right)) return isBlank(left) - isBlank(right);
      if (typeof left !== 'string' && typeof right !== 'string') return (left - right) * sign;
      const leftValue = String(left);
      const rightValue = String(right);
      if (columnId === 'priority') {
        const leftRank = priorityOrder[leftValue.toLocaleLowerCase()] ?? 99;
        const rightRank = priorityOrder[rightValue.toLocaleLowerCase()] ?? 99;
        return (leftRank - rightRank) * sign;
      }
      return leftValue.toLocaleLowerCase().localeCompare(rightValue.toLocaleLowerCase(), undefined, { numeric: true }) * sign;
    });
  }

  /* ---------- reading values ---------- */
  const kindOf = column => (column.type === 'calculated' ? column.result : column.type);
  const isNumber = column => ['number', 'currency'].includes(kindOf(column));
  function pictureOf(column, value) {
    if (isBlank(value)) return '';
    const { id, name, size, type } = value;
    if (typeof id !== 'string' || !String(type).startsWith('image/')) throw new Error(`Choose a picture for ${column.name}.`);
    return { id, name: String(name), size: Number(size) || 0, type };
  }
  const isBlank = value => value === undefined || value === null || value === '';
  function numberOf(column, value) {
    if (isBlank(value)) return '';
    const number = Number(value);
    if (!Number.isFinite(number)) throw new Error(`${column.name} needs a number.`);
    return number;
  }
  // What a person reads in a box. Dates are left to the window, which knows how this computer writes them.
  function show(column, value) {
    const kind = kindOf(column);
    if (kind === 'yesno') return value === true ? 'Yes' : 'No';
    if (isBlank(value)) return '';
    if (kind === 'picture') return value.name;
    if (kind === 'currency') return Number(value).toLocaleString(undefined, { style: 'currency', currency: column.currency || currencies[0] });
    return kind === 'number' ? Number(value).toLocaleString(undefined, { maximumFractionDigits: 6 }) : String(value);
  }

  /* ---------- tests, for filters and colour rules ---------- */
  const EMPTY = { empty: 'is empty', filled: 'is not empty' };
  const TESTS = {
    words: { contains: 'contains', is: 'is', isNot: 'is not', ...EMPTY },
    choice: { is: 'is', isNot: 'is not', ...EMPTY },
    number: { is: 'is', more: 'is more than', less: 'is less than', least: 'is at least', most: 'is at most', ...EMPTY },
    date: { is: 'is', before: 'is before', after: 'is after', today: 'is today', late: 'has passed', week: 'is in the next 7 days', ...EMPTY },
    yesno: { yes: 'is Yes', no: 'is No' },
    picture: EMPTY
  };
  const testsFor = column => TESTS[isNumber(column) ? 'number' : kindOf(column)] || TESTS.words;
  const needsValue = is => !['empty', 'filled', 'today', 'late', 'week', 'yes', 'no'].includes(is);
  const todayHere = () => new Date().toLocaleDateString('en-CA');
  function passes(column, value, rule, today) {
    const blank = isBlank(value);
    const compare = {
      more: (a, b) => a > b,
      after: (a, b) => a > b,
      less: (a, b) => a < b,
      before: (a, b) => a < b,
      least: (a, b) => a >= b,
      most: (a, b) => a <= b
    };
    switch (rule.is) {
      case 'yes':
        return value === true;
      case 'no':
        return value !== true;
      case 'empty':
        return blank;
      case 'filled':
        return !blank;
      case 'today':
        return value === today;
      case 'late':
        return !blank && value < today;
      case 'week': {
        const end = new Date(`${today}T00:00:00Z`);
        end.setUTCDate(end.getUTCDate() + 7);
        return !blank && value >= today && value <= end.toISOString().slice(0, 10);
      }
      default:
    }
    const turn = given => (isNumber(column) ? Number(given) : String(given).trim().toLocaleLowerCase());
    if (rule.is === 'isNot') return blank || turn(value) !== turn(rule.value);
    if (blank) return false;
    if (rule.is === 'contains') return turn(value).includes(turn(rule.value));
    return compare[rule.is] ? compare[rule.is](turn(value), turn(rule.value)) : turn(value) === turn(rule.value);
  }
  // A test that is still being filled in, or that uses a column that is gone, is left out.
  function readyTests(list, tests) {
    return (tests || []).flatMap(rule => {
      const column = list.columns.find(item => item.id === rule.column);
      if (!column || !Object.hasOwn(testsFor(column), rule.is)) return [];
      if (needsValue(rule.is) && (isBlank(rule.value) || (isNumber(column) && !Number.isFinite(Number(rule.value))))) return [];
      return [{ rule, column }];
    });
  }
  function fitting(list, items, filters, today = todayHere()) {
    const tests = readyTests(list, filters);
    return items.filter(item => tests.every(({ rule, column }) => passes(column, item.values[column.id], rule, today)));
  }

  /* ---------- saved views and colour rules ---------- */
  function keepView(list, view = {}, options = {}) {
    const next = cloneList(list);
    const id = options.id || view.id || makeId('view');
    const name = requiredName(view.name, 'view name');
    const views = next.views || [];
    if (views.some(other => other.id !== id && other.name.toLocaleLowerCase() === name.toLocaleLowerCase()))
      throw new Error('There is already a view with that name.');
    const kept = {
      id,
      name,
      kind: view.kind || 'items',
      query: view.query || '',
      status: view.status || '',
      filters: view.filters || [],
      hidden: view.hidden || [],
      sort: view.sort || null,
      group: view.group || ''
    };
    next.views = views.some(other => other.id === id) ? views.map(other => (other.id === id ? kept : other)) : [...views, kept];
    return touch(next, options);
  }
  function dropView(list, id, options = {}) {
    const next = cloneList(list);
    next.views = (next.views || []).filter(view => view.id !== id);
    return touch(next, options);
  }
  function setRules(list, rules, options = {}) {
    const next = cloneList(list);
    next.rules = rules.map(rule => {
      if (!tones.includes(rule.tone)) throw new Error('Choose one of the colours.');
      return { column: rule.column, is: rule.is, value: rule.value ?? '', tone: rule.tone, whole: rule.whole === true };
    });
    return touch(next, options);
  }
  // The first rule that fits gives a cell its colour, and the first one for whole items colours the item.
  function tonesOf(list, item, today = todayHere()) {
    const found = { item: '', cells: {} };
    for (const { rule, column } of readyTests(list, list.rules)) {
      const taken = rule.whole ? found.item : found.cells[column.id];
      if (taken || !passes(column, item.values[column.id], rule, today)) continue;
      if (rule.whole) found.item = rule.tone;
      else found.cells[column.id] = rule.tone;
    }
    return found;
  }

  /* ---------- reminders ---------- */
  function setReminders(list, reminders, options = {}) {
    const next = cloneList(list);
    next.reminders = reminders.map(({ column: id, before, time }) => {
      const column = next.columns.find(item => item.id === id);
      if (!column || kindOf(column) !== 'date') throw new Error('A reminder needs a date column.');
      const days = Number(before);
      if (!Number.isInteger(days) || days < 0 || days > 365) throw new Error('Choose between 0 and 365 days before.');
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error('Choose a time for the reminder.');
      return { column: id, before: days, time };
    });
    return touch(next, options);
  }

  /* ---------- whole lists ---------- */
  // Makes a list with columns of its own. The first one names the items.
  function buildList(input, options = {}) {
    const [title, ...others] = input.columns;
    let list = createList(input, options);
    list.columns = [{ id: 'title', name: requiredName(title.name, 'column name'), type: 'text', required: true, builtIn: true }];
    for (const column of others) list = addColumn(list, column, { ...options, id: column.id });
    for (const view of input.views || []) list = keepView(list, view, { ...options, id: makeId('view') });
    if (input.rules) list = setRules(list, input.rules, options);
    if (input.reminders) list = setReminders(list, input.reminders, options);
    return list;
  }
  // The same columns, views, colours and reminders, without the items.
  function copyList(list, title, options = {}) {
    const now = stamp(options.now);
    const copy = { ...structuredClone({ ...list, items: [] }), id: makeId('list'), createdAt: now, updatedAt: now };
    copy.title = requiredName(title, 'list name');
    return copy;
  }

  /* ---------- comments and files ---------- */
  function changeItem(list, itemId, options, action) {
    const next = cloneList(list);
    const item = next.items.find(record => record.id === itemId);
    if (!item) throw new Error('Record not found.');
    action(item);
    item.updatedAt = stamp(options.now);
    return touch(next, options);
  }
  function addComment(list, itemId, words, options = {}) {
    const text = String(words ?? '')
      .trim()
      .slice(0, 4000);
    if (!text) throw new Error('Write a comment first.');
    return changeItem(list, itemId, options, item => {
      item.comments = [...(item.comments || []), { id: options.id || makeId('comment'), text, at: stamp(options.now) }];
    });
  }
  const deleteComment = (list, itemId, id, options = {}) =>
    changeItem(list, itemId, options, item => {
      item.comments = (item.comments || []).filter(comment => comment.id !== id);
    });
  const addFiles = (list, itemId, files, options = {}) =>
    changeItem(list, itemId, options, item => {
      item.files = [...(item.files || []), ...files];
    });
  const removeFile = (list, itemId, id, options = {}) =>
    changeItem(list, itemId, options, item => {
      item.files = (item.files || []).filter(file => file.id !== id);
    });
  const filesIn = all =>
    all.flatMap(list => {
      const pictures = list.columns.filter(column => column.type === 'picture');
      return list.items.flatMap(item => [...(item.files || []), ...pictures.map(column => item.values[column.id]).filter(Boolean)].map(file => file.id));
    });

  const service = {
    currencies,
    tones,
    kindOf,
    isNumber,
    show,
    workOut,
    changeFormula,
    addItems,
    setReminders,
    buildList,
    copyList,
    testsFor,
    needsValue,
    fitting,
    keepView,
    dropView,
    setRules,
    tonesOf,
    addComment,
    deleteComment,
    addFiles,
    removeFile,
    filesIn,
    createList,
    renameList,
    addColumn,
    renameColumn,
    deleteColumn,
    addItem,
    updateItem,
    deleteItem,
    searchFields,
    filterItems,
    sortItems,
    statuses: statuses.slice(),
    priorities: priorities.slice()
  };
  root.BrightdeskListsService = service;
  if (typeof module !== 'undefined' && module.exports) module.exports = service;
})(typeof globalThis !== 'undefined' ? globalThis : window);
