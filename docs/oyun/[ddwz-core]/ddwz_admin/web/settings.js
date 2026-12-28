// Turns a declared schema into editors and keeps the edits that are not saved yet.
const Editor = (() => {
  const scalar = {
    boolean: () => ({kind: 'switch'}),
    integer: def => numeric(def, true),
    number: def => numeric(def, false),
    text: def => ({kind: 'text', long: def.long, min: def.min, max: def.max || 200}),
    key: () => ({kind: 'text', max: 32}),
    color: () => ({kind: 'colour'}),
    choice: (def, tools, path) => ({kind: 'select', options: def.options.map(value => ({value, label: tools.option(path, value)}))}),
    vector2: point, vector3: point, vector4: point
  };
  for (const kind of ['item', 'role', 'node', 'house']) {
    scalar[kind] = (def, tools) => {
      const options = tools.lists[kind];
      return options ? {kind: 'select', options} : {kind: 'text', max: 64};
    };
  }
  function numeric(def, integer) {
    return {kind: def.min != null && def.max != null && def.step ? 'slider' : 'number', min: def.min, max: def.max, step: def.step, unit: def.unit, integer};
  }
  function point(def, tools) {
    return {kind: 'point', pick: async () => {
      const place = await tools.place('point');
      return place && {...place.coords, w: place.heading};
    }};
  }

  // The value of a freshly added row or entry.
  function blank(def) {
    if (def.default !== undefined) return structuredCopy(def.default);
    if (def.type === 'boolean') return false;
    if (def.type === 'integer' || def.type === 'number') return Math.max(def.min ?? 0, Math.min(0, def.max ?? 0));
    if (def.type === 'choice') return def.options[0];
    if (def.type === 'color') return '#ffffff';
    if (def.type === 'list') return [];
    if (def.type === 'map') return {};
    if (def.type === 'record') return Object.fromEntries(Object.entries(def.fields)
      .filter(([, field]) => !field.optional).map(([key, field]) => [key, blank(field)]));
    if (def.type.startsWith('vector')) return {x: 0, y: 0, z: 0, w: 0};
    return '';
  }
  const structuredCopy = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));

  const make = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };
  const button = (text, run) => Object.assign(make('button', '', text), {type: 'button', onclick: run});
  function switchWords(field, words) {
    field.querySelector('.w-switch').append(make('span', 'w-on', words.on), make('span', 'w-off', words.off));
  }

  // Only the desk needs live validation. Keep the shared widget change contract.
  const checks = new WeakMap();
  function checkedField(spec, change) {
    const control = DDWZWidgets.field(spec, change);
    const {node} = control;
    const input = node.querySelector('input[type=number], .w-text, .w-area');
    const number = input?.type === 'number';
    const words = spec.words;
    const limits = () => {
      if (spec.min != null && spec.max != null) return words.range.replace('%s', spec.min).replace('%s', spec.max);
      if (spec.min != null) return words.minimum.replace('%s', spec.min);
      if (spec.max != null) return words.maximum.replace('%s', spec.max);
      return words.invalid;
    };
    function issue() {
      if (!input) return spec.required && control.get() == null ? words.required : '';
      const text = input.value.trim();
      if (spec.optional && control.get() == null && !text && !input.validity.badInput && !node.classList.contains('w-invalid')) return '';
      if (number) {
        if (!text || !Number.isFinite(input.valueAsNumber) || input.validity.rangeOverflow || input.validity.rangeUnderflow) return limits();
        if (spec.integer && !Number.isInteger(input.valueAsNumber)) return [words.whole, limits()].join(' ');
        if (input.validity.stepMismatch) return words.step.replace('%s', input.step);
      } else {
        if (spec.required && !text) return words.required;
        if (text.length < (spec.min || 0)) return words.length.replace('%s', spec.min);
      }
      return '';
    }
    function validate() {
      const error = issue();
      control.error(error);
      return !error;
    }
    if (input) {
      // Enter, Escape and a filter change can all occur before the native change event.
      input.addEventListener('input', () => input.dispatchEvent(new Event('change')));
      input.addEventListener('change', validate);
      node.querySelector('.w-slider')?.addEventListener('input', validate);
    }
    checks.set(node, validate);
    return control;
  }
  function invalid(root) {
    for (const node of root.querySelectorAll('.w-field')) {
      const check = checks.get(node);
      if (check && !check()) return node;
    }
  }

  // name(path) answers {label, note}. change(value) receives the whole new value.
  function build(def, value, path, tools, change) {
    const control = (text, run) => {
      const node = button(text, run);
      node.classList.add('w-button');
      return node;
    };
    const {label, note} = tools.name(path);
    if (scalar[def.type]) {
      const field = checkedField({...scalar[def.type](def, tools, path), optional: def.optional, label, note, value, words: tools.words}, change);
      if (def.type === 'boolean') switchWords(field.node, tools.words);
      if (def.client === false && tools.privateLabel) field.node.append(make('small', 'private', tools.privateLabel));
      if (!def.optional) return field.node;
      const box = make('div', 'optional w-optional');
      box.append(field.node, control(tools.words.clear, () => { field.set(null); change(null); }));
      return box;
    }
    const box = make('fieldset', def.type + ' w-complex w-' + def.type);
    box.append(make('legend', 'w-legend', label));
    if (def.client === false && tools.privateLabel) box.append(make('small', 'private', tools.privateLabel));
    if (note) box.append(make('p', 'w-note', note));
    if (def.type === 'record') {
      const row = {...value};
      const fields = Object.entries(def.fields).sort(([, a], [, b]) => (a.order ?? 99) - (b.order ?? 99));
      for (const [key, field] of fields) {
        box.append(build(field, row[key], [...path, key], tools, next => {
          if (next === null) delete row[key]; else row[key] = next;
          change({...row});
        }));
      }
      return box;
    }
    const list = def.type === 'list';
    let entries = list ? (value || []).map((v, i) => [i, v]) : Object.entries(value || {});
    const body = make('div', 'entries w-entries'), max = def.max || 500;
    const report = () => change(list ? entries.map(e => e[1]) : Object.fromEntries(entries));
    function appendEntry(entry) {
      const row = make('div', 'entry w-entry');
      const position = list ? entries.indexOf(entry) + 1 : entry[0];
      row.append(build(def.of, entry[1], [...path, {entry: position}], tools, next => {
        entry[1] = next;
        report();
      }), control(tools.words.remove, () => {
        entries.splice(entries.indexOf(entry), 1);
        row.remove();
        if (list) Array.from(body.children).forEach((line, i) => {
          line.querySelector('.w-label, .w-legend').textContent = String(i + 1);
        });
        add.disabled = entries.length >= max;
        report();
      }));
      body.append(row);
    }
    const key = make('input', 'w-input');
    key.setAttribute('aria-label', tools.words.id);
    const add = control(tools.words.add, () => {
      const name = key.value.trim();
      if (!list && (!name || def.keys === 'integer' && !/^-?\d+$/.test(name) || entries.some(e => e[0] === name))) return key.focus();
      entries.push([list ? entries.length : name, blank(def.of)]);
      key.value = '';
      appendEntry(entries[entries.length - 1]);
      add.disabled = entries.length >= max;
      report();
    });
    entries.forEach(appendEntry);
    add.disabled = entries.length >= max;
    box.append(body);
    if (!list) box.append(key);
    box.append(add);
    return box;
  }
  return {field: checkedField, invalid, build, blank, copy: structuredCopy, make, button, switchWords};
})();
