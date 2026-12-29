const {make, button, build, blank, copy} = Editor;
const $ = id => document.getElementById(id);
let labels = {}, desk = {}, section = 'players', person, search = '', pageNumber = 1, waiting;
const L = key => labels[key] ?? key;
const words = () => ({
  range: L('field_range'), minimum: L('field_min'), maximum: L('field_max'),
  length: L('field_length'), whole: L('field_whole'), step: L('field_step'), required: L('error_empty'),
  on: L('switch_on'), off: L('switch_off'),
  invalid: L('error_invalid'), search: L('search_options'), add: L('add'), remove: L('remove'), pick: L('place_point'),
  empty: L('empty'), more: L('more_rows'), id: L('id'), clear: L('clear')
});

// Where a refused value is wrong, for example 'tasks.charms.2 · answer'.
const problem = detail => [detail.index && '#' + detail.index, detail.path, detail.code && (labels['problem_' + detail.code] || detail.code)]
  .filter(Boolean).join(' · ');
let confirmation;
function notice(text, error = false) {
  confirmation = null;
  $('notice').classList.toggle('error', error);
  $('notice').textContent = text || '';
}
function fail(text) { notice(text, true); }
function focusError(node) {
  const field = node.querySelector('input[type=number], .w-text, .w-area, .w-choice, .w-switch');
  field?.focus({preventScroll: true});
  node.scrollIntoView({block: 'nearest'});
  fail([node.querySelector('.w-label')?.textContent, node.querySelector('.w-problem')?.textContent].filter(Boolean).join(' · '));
}
function requireReason(input) {
  if (input.value.trim()) return true;
  input.focus();
  fail(L('reason') + ' · ' + L('error_empty'));
  return false;
}
function unsaved() {
  return pendingRows().length > 0 || !!$('page').querySelector('.manuscript.dirty-draft, form.edited, .transfer.edited, input[data-edited]');
}
// Confirm the same destination only. Typing or another command cancels the first press.
function leave(target, dirty = unsaved()) {
  if (!dirty) return true;
  if (confirmation === target) {
    notice();
    return true;
  }
  fail(L('confirm_leave'));
  confirmation = target;
  return false;
}
function guard(node, dirty) {
  const run = node.onclick;
  node.onclick = event => { if (leave(node, dirty?.())) return run(event); };
  return node;
}
function resetConfirmation() { if (confirmation) notice(); }
document.addEventListener('input', event => {
  notice();
  const input = event.target;
  if (input.matches('.transfer textarea')) input.closest('.transfer').classList.add('edited');
  if (input.matches('.preferences > input,.manuscript > input,.history > input,.transfer > input,.contents > input'))
    input.toggleAttribute('data-edited', !!input.value);
}, true);
document.addEventListener('click', event => {
  if (confirmation && (confirmation === $('desk') || !confirmation.contains(event.target))) resetConfirmation();
}, true);

// Every answer is {value} or {code, detail}. A problem is named once and the caller gets nothing.
async function ask(name, data = {}, onError) {
  const log = name.startsWith('log') && name !== 'logsOff';
  const session = log && logSession;
  let reply;
  if (!inGame) {
    const value = await window.sample?.(name, data);
    if (!log || !value?.code || (value.code !== 'unavailable' && name !== 'logs' && name !== 'logTools')) return value;
    reply = value;
  } else reply = await fetch('https://' + GetParentResourceName() + '/' + name, {
    method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(data)
  }).then(r => r.json()).catch(() => null);
  const code = reply ? reply.code || reply.error : 'error';
  if (reply && reply.value != null) return reply.value;
  if (name === 'logsOff' || log && session !== logSession) return;
  if (onError?.(code, reply?.detail)) return;
  if (log && code === 'unavailable') return fail(L('logs_missing'));
  const suffix = String(code).match(/\(K-\d+\)$/)?.[0];
  const message = labels['error_' + code] || labels['error_' + String(code).split(' ')[0]] || L('error_error');
  fail([message, reply?.detail && problem(reply.detail), suffix && !message.includes(suffix) && suffix].filter(Boolean).join(' '));
}
function clip(text) {
  const area = make('textarea');
  area.value = text;
  document.body.append(area);
  area.select();
  if (document.execCommand('copy')) notice(L('copied_all'));
  area.remove();
}
const core = (method, ...args) => ask('settings', {method, body: JSON.stringify(args)});
const place = async (kind, size) => {
  const answer = new Promise(done => waiting = done); // The place can be there before the reply to the request.
  $('desk').hidden = true;
  if (!await ask('place', {kind, size})) messages.placed();
  return answer;
};

// All marks are local SVG symbols. Keep labels as text nodes.
function ink(id) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg'), use = document.createElementNS(ns, 'use');
  svg.setAttribute('class', 'ink');
  svg.setAttribute('aria-hidden', 'true');
  use.setAttribute('href', '#ink-' + id);
  svg.append(use);
  return svg;
}
function caption(id, text) {
  const title = make('h3', '', text);
  title.prepend(ink(id));
  return title;
}
function emptyPage() {
  const message = make('p', 'vacant', L('empty'));
  message.prepend(ink('desk'));
  return message;
}
function seek(input) {
  const label = make('label', 'seek');
  label.append(ink('search'), input);
  return label;
}
const pane = (name, ...nodes) => {
  const node = make('div', 'pane ' + name);
  node.append(...nodes.filter(Boolean));
  return node;
};
const show = (...panes) => $('page').replaceChildren(...panes);
const heading = text => make('h2', '', text);

// ---- Actions. A field list opens a form, an empty one runs at once.
const target = [
  ['place', {visit: [], bring: [], sendback: [], freeze: [], thaw: [], spectate: []}],
  ['care', {heal: [], revive: ['reason']}],
  ['bag', {inspect_bag: ['reason'], give_item: ['item', 'amount', 'reason'], take_item: ['item', 'amount', 'reason'], clear_bag: ['reason']}],
  ['funds', {balance: ['pocket'], give_money: ['pocket', 'amount', 'reason'], take_money: ['pocket', 'amount', 'reason'], set_balance: ['pocket', 'amount', 'reason']}],
  ['school', {points: ['points', 'reason'], set_role: ['role', 'grade', 'reason'], remove_role: ['role', 'reason'], duel_stop: ['reason']}],
  ['conduct', {note: ['reason'], warn: ['reason'], kick: ['reason'], suspend: ['minutes', 'reason'], ban: ['minutes', 'reason'], permanent: ['reason'], ban_info: ['reason']}],
  ['staff', {delegate: ['right', 'minutes', 'reason'], history: ['page']}]
];
const world = [
  ['sky', {set_weather: ['weather'], set_time: ['hour', 'minute']}],
  ['notices', {announce: ['reason'], listen: []}],
  ['travel', {noclip: [], invisible: [], waypoint: [], coordinates: ['x', 'y', 'z']}],
  ['cleaning', {inspect: [], sweep: [], sweep_cars: [], impound: ['reason']}],
  ['access', {maintenance: ['reason'], reopen: ['reason'], ban_lookup: ['ref', 'reason'], unban: ['ref', 'reason'], reinstate: ['ref', 'reason']}]
];
const dangerous = new Set(['kick','suspend','ban','permanent','clear_bag','maintenance','sweep','sweep_cars','remove_role','set_balance']);
const confirmed = ['sweep', 'sweep_cars']; // Nothing to fill in, yet a second click is needed.
const choices = list => list.map(value => ({value, label: L(value)}));
function spec(name, action, data) {
  const whole = (min, max) => ({kind: 'number', integer: true, min, max});
  const kinds = {
    weather: () => ({kind: 'select', options: choices(['CLEAR', 'CLOUDS', 'FOGGY', 'RAIN', 'THUNDER', 'SNOW'])}),
    hour: () => whole(0, 23), minute: () => whole(0, 59),
    reason: () => ({kind: 'text', max: 128, long: true}), item: () => ({kind: 'text', max: 64}), ref: () => ({kind: 'text', max: 38}),
    amount: () => whole(action === 'set_balance' ? 0 : 1, action.endsWith('_item') ? data.itemLimit : data.moneyLimit),
    minutes: () => action === 'delegate' ? whole(0, 60) : whole(1, data.maxMinutes),
    points: () => whole(-1000, 1000), page: () => whole(1, 65535),
    x: () => ({kind: 'number', min: -10000, max: 10000}), y: () => ({kind: 'number', min: -10000, max: 10000}),
    z: () => ({kind: 'number', min: -200, max: 1500}),
    pocket: () => ({kind: 'select', options: choices(['wallet', 'bank'])}),
    right: () => ({kind: 'select', options: choices(['teleport', 'spectate', 'warn', 'heal'])}),
    role: () => ({kind: 'select', options: data.jobs?.length ? data.jobs : choices(['ministry', 'professor', 'auror'])}),
    grade: () => whole(0, 255)
  };
  return kinds[name]();
}

function form(action, fields, data, run) {
  const values = {pocket: 'wallet', page: 1}, box = make('form', 'action'), grades = make('div');
  box.noValidate = true;
  const title = action !== 'reply' && data.src != null && data.name ? L(action) + ' · #' + data.src + ' ' + data.name : L(action);
  box.append(make('h3', '', title));
  const edited = () => box.classList.add('edited');
  box.addEventListener('input', event => { if (!event.target.closest('.w-options')) edited(); });
  for (const name of fields) {
    const drawGrades = () => {
      const options = data.jobs?.find(job => job.value === values.role)?.grades;
      delete values.grade;
      if (options) grades.replaceChildren(Editor.field({kind: 'select', options, required: true, label: L('grade'), words: words()},
        value => { edited(); values.grade = value; }).node);
    };
    if (name === 'grade' && data.jobs?.length) { box.append(grades); continue; }
    const label = L(action === 'reply' && name === 'reason' ? 'reply_text' : name);
    box.append(Editor.field({...spec(name, action, data), required: true, label, value: values[name], words: words()}, value => {
      edited();
      values[name] = value;
      if (name === 'role' && fields.includes('grade')) drawGrades();
    }).node);
  }
  const submit = make('button', 'primary', L(action === 'reply' ? 'send_reply' : action));
  if (dangerous.has(action)) submit.classList.add('caution');
  box.append(submit);
  box.onsubmit = async event => {
    event.preventDefault();
    if (submit.disabled) return;
    const invalid = Editor.invalid(box);
    if (invalid) return focusError(invalid);
    const args = Object.fromEntries(fields.map(name => [name, values[name]]));
    if (fields.some(name => args[name] == null || args[name] === '')) return fail(L('error_invalid'));
    submit.disabled = true;
    await run(args);
    submit.disabled = false;
  };
  return box;
}

function result(action, value) {
  const box = make('div', 'result'), rows = value.rows || value.history;
  const table = (columns, list) => DDWZWidgets.table({
    columns: columns.map(key => ({key, label: L(key)})), rows: list, id: columns[0], words: words()
  }).node;
  if (value.rows) box.append(table(['slot', 'label', 'count'], value.rows));
  else if (value.history) box.append(table(['stamp', 'action', 'reason', 'outcome'], value.history.map(outcome)));
  else if (value.balance != null) box.append(make('p', '', L('funds') + ' ' + value.balance));
  else if (value.reference) box.append(make('p', '', [value.reference, value.state && L('ban_' + value.state), value.date, value.reason]
    .filter(Boolean).join(' · ')), button(L('copy'), () => clip(value.reference)));
  else if (value.x != null) box.append(make('p', '', [value.model, value.x.toFixed(2), value.y.toFixed(2), value.z.toFixed(2)].filter(v => v != null).join(' ')));
  else if (value.count != null) box.append(make('p', '', L('removed_count') + ' ' + value.count));
  else if (!rows) return;
  return box;
}
const outcome = row => ({...row, action: L(row.action), outcome: L('outcome_' + row.outcome)});

// Buttons, the open form and the last answer. again() draws the page with a fresh key.
function actions(groups, data, src, again) {
  const box = make('div', 'action-area'), bands = make('div', 'actions'), slot = make('div', 'slot');
  async function run(action, args) {
    const value = await ask('act', {key: data.key, action, args, src});
    if (!box.isConnected) return;
    if (value == null) { // The key is used up. The typed form stays and gets a fresh one.
      const fresh = await ask(src ? 'refresh' : 'desk', src ? {src} : {}, () => true);
      if (fresh) data.key = fresh.key;
      return;
    }
    notice(L(action) + ' · ' + L(value.partial ? 'outcome_partial' : 'outcome_done'));
    again(value === true ? null : result(action, value));
  }
  for (const [group, list] of groups) {
    const row = make('div', 'group ' + group);
    for (const [action, fields] of Object.entries(list)) {
      if (!data.choices?.[action]) continue;
      const control = button(L(action), () => {
        if (control.classList.contains('opened')) return;
        if (!leave(control, !!slot.querySelector('.edited'))) return;
        if (!fields.length && !confirmed.includes(action)) return run(action, {});
        bands.querySelector('.opened')?.classList.remove('opened');
        control.classList.add('opened');
        const editor = form(action, fields, data, args => run(action, args));
        slot.replaceChildren(editor);
        const reveal = () => {
          if (control.isConnected) control.scrollIntoView({block: 'nearest', inline: 'nearest'});
        };
        const observer = new ResizeObserver(() => {
          if (!editor.isConnected) observer.disconnect();
          else reveal();
        });
        observer.observe(editor);
        reveal();
      });
      if (dangerous.has(action)) {
        control.classList.add('caution');
        control.prepend(ink('alert'));
      }
      row.append(control);
    }
    if (row.childElementCount) {
      const band = make('div', 'band');
      band.append(caption(group, L(group === 'sky' ? 'sky' : 'group_' + group)), row);
      bands.append(band);
    }
  }
  box.append(bands, slot);
  return box;
}

// ---- Pages
function detail(data, answer) {
  person = data.src;
  const facts = [data.house && L('house_' + data.house), data.year && L('school_year').replace('%s', data.year), data.number, data.jobLabel, data.gradeLabel,
    data.job && L(data.duty ? 'working' : 'resting')].filter(Boolean).join(' · ');
  const lines = (title, list, format) => list?.length ? [caption(title, L(title)), ...list.map(x => make('p', '', format(x)))] : [];
  const identity = make('header', 'identity');
  identity.append(ink('star'), heading('#' + data.src + ' ' + data.name), make('p', 'facts', facts));
  const notes = make('div', 'notes');
  notes.append(
    ...lines('warnings', data.warnings, w => w.stamp + ' · ' + w.reason),
    ...lines('notes', data.notes, n => [n.stamp, n.author, n.body].filter(Boolean).join(' · ')),
    ...[data.permissions && make('p', 'rights', Object.keys(data.permissions).map(node => L('node_' + node)).join(', '))].filter(Boolean));
  return pane('detail', identity, notes,
    actions(target, data, data.src, async next => {
      const fresh = await ask('refresh', {src: data.src});
      if (person !== data.src || !$('page').querySelector('.detail')) return;
      if (fresh) replaceDetail(fresh, next); else pages.players();
    }), answer);
}
function replaceDetail(data, answer) {
  const first = !$('page').querySelector('.detail');
  $('page').querySelector('.detail')?.remove();
  $('page').querySelector('.roster')?.classList.add('split');
  $('page').querySelectorAll('.roster .rows button').forEach(node => {
    const selected = node.classList.contains('peer-' + data.src);
    node.classList.toggle('current', selected);
    node.setAttribute('aria-current', selected);
  });
  $('page').append(detail(data, answer));
  if (first) $('page').querySelector('.roster .current')?.scrollIntoView({block: 'nearest'});
}
function pager(data, go) {
  const box = make('div', 'pager');
  const back = guard(button(L('prev'), () => go(-1))), next = guard(button(L('next'), () => go(1)));
  back.disabled = pageNumber <= 1;
  next.disabled = data.pages ? pageNumber >= data.pages : !data.more;
  box.append(back, make('span', '', pageNumber + (data.pages ? ' / ' + data.pages : '')), next);
  return box;
}
const turn = draw => step => { pageNumber += step; draw(); };

let playerRequest = 0;
const pages = {
  async players() {
    const request = ++playerRequest;
    const data = await ask('players', {page: pageNumber, text: search});
    if (!data || request !== playerRequest || $('desk').hidden) return;
    pageNumber = data.page;
    const input = make('input');
    Object.assign(input, {type: 'search', value: search, maxLength: 48, placeholder: L('query')});
    const roster = pane('list roster', seek(input));
    let timer, key = data.key;
    person = undefined;
    const live = token => roster.isConnected && !$('desk').hidden && token === playerRequest;
    function draw(result) {
      key = result.key;
      const list = make('div', 'rows');
      for (const row of result.items) {
        const node = button('', async () => {
          if (person === row.src && unsaved()) return;
          if (!leave(node)) return;
          clearTimeout(timer);
          const token = ++playerRequest;
          const found = await ask('detail', {key, src: row.src});
          if (!live(token)) return;
          if (!found || found.key !== key) {
            // A rotated detail token is not a roster token. Renew only the roster.
            const fresh = await ask('players', {page: pageNumber, text: search});
            if (!live(token)) return;
            if (fresh) {
              const top = list.scrollTop;
              const focused = document.activeElement === node;
              draw(fresh);
              roster.querySelector('.rows').scrollTop = top;
              if (focused) roster.querySelector('.peer-' + row.src)?.focus({preventScroll: true});
            }
          }
          if (found) replaceDetail(found);
        });
        node.append(make('span', 'serial', row.src), make('span', 'name', row.name), ink(row.selectable ? 'right' : 'lock'));
        node.classList.add('peer-' + row.src);
        node.disabled = !row.selectable;
        node.classList.toggle('current', row.src === person);
        node.setAttribute('aria-current', row.src === person);
        list.append(node);
      }
      if (!result.items.length) list.append(emptyPage());
      roster.querySelector('.rows')?.remove();
      roster.querySelector('.pager')?.remove();
      roster.append(list, pager(result, turn(pages.players)));
    }
    input.oninput = () => {
      clearTimeout(timer);
      const token = ++playerRequest;
      timer = setTimeout(async () => {
        if (!live(token)) return;
        const text = input.value;
        const fresh = await ask('players', {page: 1, text});
        if (!live(token) || !fresh) return;
        search = text;
        pageNumber = fresh.page;
        draw(fresh);
      }, 160);
    };
    draw(data);
    show(roster);
  },

  async reports(_, after = 0) {
    const data = await ask('reports', {cursor: after});
    if (!data) return;
    const list = make('div', 'rows');
    for (const row of data.items) {
      const node = button('', () => openCase(row.number));
      node.append(make('span', 'serial', '#' + row.number), make('span', 'name', row.name),
        make('span', 'state ' + row.state, L(row.state)), make('span', 'body', row.body), ink('right'));
      list.append(node);
    }
    if (!data.items.length) list.append(emptyPage());
    if (data.more) list.append(button(L('more_rows'), () => pages.reports(null, data.cursor)));
    show(pane('list reports', heading(L('reports')), list));
  },

  async world(answer) {
    const data = await ask('desk');
    if (!data) return;
    desk = data;
    const tools = make('div', 'group'), out = make('div', 'slot');
    if (data.world) for (const kind of ['point', 'sphere', 'box', 'poly']) tools.append(button(L('place_' + kind), async () => {
      const found = await place(kind);
      if (!found) return;
      const text = JSON.stringify(found);
      out.replaceChildren(make('p', '', text), button(L('copy'), () => clip(text)));
    }));
    const area = actions(world, data, undefined, next => pages.world(next));
    if (data.world) {
      const band = make('div', 'band');
      band.append(caption('place', L('group_place')), tools);
      area.querySelector('.actions').append(band);
    }
    show(pane('world', area, out,
      answer instanceof Node && answer));
  },

  async ledger(filter = {person: '', action: '', outcome: ''}) {
    const draw = () => pages.ledger(filter), data = await ask('ledger', {page: pageNumber, ...filter});
    if (!data) return;
    const names = [...new Set([...target, ...world].flatMap(group => Object.keys(group[1])))];
    const pick = (key, list, label) => DDWZWidgets.field({kind: 'select', label: L(label), value: filter[key], words: words(),
      options: [{value: '', label: L('all')}, ...list]}, value => { filter[key] = value; pageNumber = 1; draw(); }).node;
    const who = DDWZWidgets.field({kind: 'text', max: 64, label: L('person'), value: filter.person, words: words()},
      value => { filter.person = value; pageNumber = 1; draw(); }).node;
    show(pane('ledger', heading(L('ledger')), who, pick('action', choices(names), 'action'),
      pick('outcome', ['done', 'partial', 'unknown', 'denied'].map(value => ({value, label: L('outcome_' + value)})), 'outcome'),
      DDWZWidgets.table({id: 'id', rows: data.items.map(outcome), words: words(),
        columns: ['stamp', 'actor', 'target', 'action', 'reason', 'outcome'].map(key => ({key, label: L(key)}))}).node,
      pager(data, turn(draw))));
  },

  async bans() {
    const data = await ask('bans', {page: pageNumber});
    if (!data) return;
    show(pane('bans', heading(L('bans')), DDWZWidgets.table({id: 'id', words: words(),
      rows: data.items.map(row => ({...row, expires: row.expires || L('indefinite')})),
      columns: ['created', 'expires', 'reason', 'id'].map(key => ({key, label: L(key)}))}, async row => {
      const fresh = await ask('desk');
      if (!fresh?.choices.unban) return;
      show(pane('bans', heading(row.reason), form('unban', ['reason'], fresh, async args => {
        if (!await ask('act', {key: fresh.key, action: 'unban', args: {...args, ref: row.id}})) return;
        notice(L('unban') + ' · ' + L('outcome_done'));
        pages.bans();
      }), guard(button(L('back'), pages.bans))));
    }).node, pager(data, turn(pages.bans))));
  },

  logs: openLogs,
  settings: () => openSettings()
};

async function openCase(number) {
  const data = await ask('case', {number});
  if (!data) return;
  const send = async (action, text) => {
    const done = await ask('caseAction', {key: data.key, number, action, text});
    if (!done) {
      const fresh = await ask('case', {number}, () => true);
      if (fresh) data.key = fresh.key;
      return;
    }
    if (action === 'close') return pages.reports();
    openCase(number);
  };
  show(pane('case', heading('#' + number + ' ' + data.name), make('p', '', data.body), ...data.replies.map(r => make('p', 'reply', r.body)),
    data.state === 'free' && button(L('claim'), () => send('claim')),
    data.state === 'mine' && data.canReply && form('reply', ['reason'], data, args => send('reply', args.reason)),
    data.state === 'mine' && guard(button(L('close'), () => send('close'))), guard(button(L('back'), pages.reports))));
}

// ---- Settings, built from the catalogue alone. A new resource needs no change here.
let catalog = [], named = {}, edits = new Map(), chosen, onlyChanged = false, find = '', lists = {};
// A hidden setting must retain the actual control, not just its last valid value.
const settingCache = new Map();
const pendingRows = () => [...settingCache.values()].filter(({row}) => row.classList.contains('dirty'));
function clearEdits() {
  edits.clear();
  settingCache.clear();
}
function updatePending() {
  const pending = pendingRows();
  const save = $('page').querySelector('.preferences > button');
  if (save) save.textContent = L('save') + (pending.length ? ' ' + pending.length : '');
  const resources = new Set(pending.map(item => item.resource));
  $('page').querySelectorAll('.sources .rows button').forEach(node => {
    node.classList.toggle('waiting', resources.has(node.dataset.resource));
  });
}
const bare = resource => resource.replace(/^ddwz_/, '');
const nameOf = (resource, path) => key => named[resource]?.[path + '.' + key];

async function openSettings(keep) {
  const data = await core('GetCatalog');
  if (!data) return;
  catalog = data;
  if (!keep) clearEdits();
  else for (const [key, entry] of settingCache) {
    if (!entry.row.classList.contains('dirty')) settingCache.delete(key);
  }
  await Promise.all(catalog.filter(r => !named[r.resource]).map(async r => named[r.resource] = await ask('words', {resource: r.resource}) || {}));
  if (!lists.node) lists.node = (await core('GetPermissionNodes'))?.map(value => ({value, label: value}));
  if (!catalog.some(r => r.resource === chosen)) chosen = catalog[0]?.resource;
  drawSettings();
}
const tools = (resource, root) => ({
  words: words(), lists, place, privateLabel: root.startsWith('content.') && L('private_field'),
  option: (path, value) => nameOf(resource, root + '.' + path[0])(value) || value,
  name(path) {
    const last = path[path.length - 1];
    if (last?.entry != null) return {label: String(last.entry)}; // A list position or map id names itself.
    const read = nameOf(resource, [root, ...path.filter(part => part.entry == null)].join('.'));
    return {label: read('label') || String(last ?? ''), note: read('help')};
  }
});

function drawSettings() {
  const input = make('input');
  Object.assign(input, {type: 'search', value: find, placeholder: L('search_settings')});
  input.oninput = () => { find = input.value.toLocaleLowerCase(document.documentElement.lang || undefined); drawRows(); };
  const only = DDWZWidgets.field({kind: 'switch', label: L('only_changed'), value: onlyChanged, words: words()}, value => { onlyChanged = value; drawRows(); });
  Editor.switchWords(only.node, words());
  const tree = make('div', 'rows'), body = make('div', 'settings');
  function matches(resource, item) {
    const label = nameOf(resource, 'setting.' + item.key)('label') || item.key;
    return (!onlyChanged || item.changed) && (!find || (item.key + ' ' + label + ' ' + resource).toLocaleLowerCase(document.documentElement.lang || undefined).includes(find));
  }
  function reveal(resource) {
    chosen = resource;
    find = input.value = '';
    onlyChanged = false;
    only.set(false);
    drawRows();
    body.scrollTop = 0;
    tree.querySelector('[aria-current=true]')?.scrollIntoView({block: 'nearest'});
  }
  function drawRows() {
    const filtering = !!find || onlyChanged;
    tree.replaceChildren(...catalog.map(entry => {
      const count = (entry.settings || []).filter(item => matches(entry.resource, item)).length;
      const node = button(bare(entry.resource), () => {
        if (!filtering && entry.resource === chosen) return;
        if (leave(node)) reveal(entry.resource);
      });
      node.dataset.resource = entry.resource;
      node.append(make('span', 'total', count));
      if (!filtering) node.setAttribute('aria-current', entry.resource === chosen);
      return node;
    }));
    const shown = filtering ? catalog : catalog.filter(entry => entry.resource === chosen);
    body.replaceChildren(...shown.flatMap(entry => {
      const rows = settingRows(entry, item => matches(entry.resource, item));
      if (filtering && rows.length) rows.unshift(heading(bare(entry.resource)));
      return rows;
    }));
    if (!body.childElementCount) body.append(emptyPage());
    updatePending();
  }
  const reason = make('input');
  Object.assign(reason, {placeholder: L('reason'), maxLength: 128});
  const save = button(L('save'), async () => {
    for (const {row, resource} of settingCache.values()) {
      const invalid = Editor.invalid(row);
      if (!invalid) continue;
      if (!row.isConnected) reveal(resource);
      return focusError(invalid);
    }
    if (!edits.size) return notice(L('no_changes'));
    if (!requireReason(reason)) return;
    await saveWhileLocked(save, async () => {
      if (await core('ChangeSettings', [...edits.values()], reason.value.trim())) {
        clearEdits();
        notice(L('saved'));
        await openSettings();
      }
    });
  });
  show(pane('list sources', seek(input), only.node, tree, guard(button(L('versions'), () => history({}))), guard(button(L('transfer'), transfer))),
    pane('editor preferences', body, reason, save));
  drawRows();
}

function settingRows(entry, wanted) {
  const {resource} = entry, nodes = [], groups = {};
  for (const item of (entry.settings || []).filter(wanted)) (groups[item.def.group || ''] ??= []).push(item);
  for (const [group, items] of Object.entries(groups)) {
    if (group) nodes.push(make('h3', '', named[resource]['setting_group.' + group] || group));
    items.sort((a, b) => (a.def.order ?? 99) - (b.def.order ?? 99) || a.key.localeCompare(b.key));
    for (const item of items) {
      const id = resource + '.' + item.key;
      if (settingCache.has(id)) {
        nodes.push(settingCache.get(id).row);
        continue;
      }
      const row = make('div', 'setting');
      settingCache.set(id, {resource, row});
      const mark = () => {
        row.classList.add('dirty');
        updatePending();
      };
      const change = data => {
        notice();
        const changed = data.reset || JSON.stringify(data.value) !== JSON.stringify(item.value);
        if (changed) edits.set(id, {resource, key: item.key, version: item.version, ...data});
        else edits.delete(id);
        row.classList.toggle('reset', !!data.reset);
        row.classList.toggle('dirty', changed);
        updatePending();
      };
      const editor = value => build(item.def, copy(value), [item.key], tools(resource, 'setting'), next => change({value: next}));
      row.append(editor(item.value));
      row.addEventListener('input', event => {
        if (event.target.closest('.w-invalid')) mark();
      });
      const flags = make('div', 'flags');
      if (item.changed) flags.append(make('small', 'changed', L('modified')));
      flags.append(make('small', 'unsaved', L('unsaved')), make('small', 'reverting', L('reset_ready')));
      if (item.def.restart || item.pending) flags.append(make('small', item.pending ? 'pending' : 'restart', L(item.pending ? 'pending_restart' : 'needs_restart')));
      row.append(flags);
      if (item.changed) row.append(guard(button(L('default'), () => {
        change({reset: true});
        row.firstElementChild.replaceWith(editor(item.default));
        notice(L('reset_ready'));
      }), () => row.classList.contains('dirty')));
      row.append(guard(button(L('versions'), () => history({resource, scope: '', item: item.key}))));
      nodes.push(row);
    }
  }
  if (!find && !onlyChanged) for (const kind of entry.content || []) {
    const title = named[resource]['content.' + kind.kind + '.label'] || kind.kind;
    nodes.push(guard(button(title + ' ' + kind.rows + (kind.drafts ? ' · ' + L('drafts') + ' ' + kind.drafts : ''), () => kind.def.fields?.enabled && kind.def.fields.why ? switches(resource, kind) : content(resource, kind))));
  }
  return nodes;
}

let saving = false;
async function saveWhileLocked(control, run) {
  if (saving) return;
  saving = true;
  control.disabled = true;
  const locked = [...$('page').querySelectorAll('input:enabled, textarea:enabled, button:enabled')];
  locked.forEach(node => node.disabled = true);
  try { await run(); }
  finally {
    locked.forEach(node => node.disabled = false);
    control.disabled = false;
    saving = false;
  }
}

// Lists whose rows open and close: find rows, mark one or many, switch them all at once. The change is live.
async function switches(resource, kind) {
  const [rows, names] = await Promise.all([core('GetContent', resource, kind.kind), ask('names', {resource})]);
  if (!rows) return;
  const root = 'content.' + kind.kind, title = named[resource][root + '.label'] || kind.kind;
  const marked = new Set(), reason = make('input'), find = make('input'), count = make('p');
  Object.assign(reason, {placeholder: L('reason'), maxLength: 200});
  Object.assign(find, {placeholder: L('switch_find'), maxLength: 48});
  const columns = [
    {key: 'mark', label: '●', format: (_, row) => marked.has(row.id) ? '●' : ''},
    {key: 'number', label: L('id')}, {key: 'name', label: L('switch_name')},
    {key: 'open', label: L('switch_state'), format: open => L(open ? 'switch_open' : 'switch_closed')},
    {key: 'why', label: L('switch_why')}
  ];
  const lines = rows.filter(row => row.live).map(row => ({id: row.id, number: Number(row.id), mark: 0,
    name: row.live.name || names?.[row.id] || row.id, open: row.live.enabled, why: row.live.why || ''}));
  const table = DDWZWidgets.table({id: 'id', words: words(), columns, rows: lines}, row => {
    if (!marked.delete(row.id)) marked.add(row.id);
    draw();
  });
  // The same search as the table, so "mark all" takes exactly the rows on the list.
  const found = () => {
    const text = find.value.toLocaleLowerCase().trim();
    return lines.filter(row => columns.some(column => String(column.format ? column.format(row[column.key], row) : row[column.key] ?? '').toLocaleLowerCase().includes(text)));
  };
  function draw() {
    table.set(lines);
    count.textContent = L('switch_marked').replace('%s', marked.size);
    openAll.disabled = closeAll.disabled = none.disabled = !marked.size;
  }
  find.addEventListener('input', () => table.filter(find.value));
  const change = async (control, open) => {
    if (!requireReason(reason)) return;
    const why = reason.value.trim();
    await saveWhileLocked(control, async () => {
      if (await core('PatchContent', resource, kind.kind, [...marked], {enabled: open, why: !open && why}, why)) {
        await switches(resource, kind);
        notice(L('saved'));
      }
    });
  };
  const all = button(L('switch_all'), () => { for (const row of found()) marked.add(row.id); draw(); });
  const none = button(L('switch_none'), () => { marked.clear(); draw(); });
  const openAll = button(L('switch_do_open'), () => change(openAll, true));
  const closeAll = button(L('switch_do_close'), () => change(closeAll, false));
  closeAll.classList.add('caution');
  closeAll.prepend(ink('alert'));
  const busy = () => marked.size > 0;
  show(pane('list contents switches', guard(button(L('back'), drawSettings), busy), heading(title), seek(find), table.node),
    pane('editor manuscript', make('p', '', L('switch_help')), count, all, none, reason, openAll, closeAll,
      guard(button(L('switch_values'), () => content(resource, kind)), busy),
      guard(button(L('versions'), () => history({resource, scope: kind.kind})), busy)));
  draw();
}

async function content(resource, kind, selected) {
  const rows = await core('GetContent', resource, kind.kind);
  if (!rows) return;
  const root = 'content.' + kind.kind, title = named[resource][root + '.label'] || kind.kind;
  const reason = make('input');
  Object.assign(reason, {placeholder: L('reason'), maxLength: 128});
  const side = pane('editor manuscript');
  const dirty = () => side.classList.contains('dirty-draft');
  const leavingRow = () => dirty() || !!reason.value;
  const act = async (control, method, ...args) => {
    if (method === 'PublishContent' && dirty()) return;
    if (method === 'SaveDraft' && 'value' in args[1]) {
      const invalid = Editor.invalid(side);
      if (invalid) return focusError(invalid);
    }
    if (!requireReason(reason)) return;
    await saveWhileLocked(control, async () => {
      if (await core(method, resource, kind.kind, ...args, reason.value.trim())) {
        await content(resource, kind, selected);
        if (!side.isConnected) notice(L('saved'));
      }
    });
  };
  const drafts = rows.filter(row => row.draftVersion);
  const table = DDWZWidgets.table({id: 'id', words: words(), columns: [
    {key: 'id', label: L('id')}, {key: 'origin', label: L('origin'), format: value => L('origin_' + value)},
    {key: 'draftVersion', label: L('drafts'), format: value => value ? '●' : ''}
  ], rows}, row => { selected = row.id; edit(row); });
  // Guard before the shared table changes aria-selected, for mouse and Enter alike.
  function beforePick(event) {
    if (event.type === 'keydown' && event.key !== 'Enter') return;
    const line = event.target.closest('tbody tr');
    if (!line) return;
    if (line.dataset.id === String(selected) || event.repeat || saving || !leave(line, leavingRow())) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }
  table.node.addEventListener('click', beforePick, true);
  table.node.addEventListener('keydown', beforePick, true);
  const publishAll = button(L('publish_all') + ' ' + drafts.length, () => {
    if (!reason.isConnected) list.append(reason);
    act(publishAll, 'PublishContent', drafts.map(row => row.id));
  });
  function edit(row) {
    selected = row.id;
    reason.value = '';
    reason.removeAttribute('data-edited');
    side.classList.remove('dirty-draft');
    publishAll.disabled = false;
    let value = copy(row.draft?.value ?? row.live ?? blank({type: 'record', fields: kind.def.fields}));
    const change = data => ({version: row.draftVersion || 0, ...data});
    const save = button(L('save_draft'), () => act(save, 'SaveDraft', row.id, change({value})));
    const publish = button(L('publish'), () => act(publish, 'PublishContent', [row.id]));
    const status = make('p', '', row.draft ? L('draft_' + row.draft.action) : '');
    function mark() {
      notice();
      side.classList.add('dirty-draft');
      status.textContent = L('unsaved');
      save.classList.add('commit');
      publish.classList.remove('commit');
      publish.disabled = publishAll.disabled = true;
    }
    const editor = build({type: 'record', fields: kind.def.fields}, value, [], tools(resource, root), next => {
      value = next;
      mark();
    });
    editor.addEventListener('input', event => {
      if (event.target.closest('.w-field') && !event.target.closest('.w-options')) mark();
    });
    side.replaceChildren(heading(row.id), editor, status, reason, save);
    if (row.draftVersion) {
      publish.classList.add('commit');
      const discard = button(L('discard'), () => act(discard, 'DiscardDraft', [row.id]));
      discard.classList.add('caution');
      discard.prepend(ink('alert'));
      side.append(publish, guard(discard, dirty));
    } else save.classList.add('commit');
    if (row.origin === 'edited' || row.origin === 'removed') {
      const reset = button(L('default'), () => act(reset, 'SaveDraft', row.id, change({reset: true})));
      side.append(guard(reset, dirty));
    }
    if (!kind.fixed && row.live) {
      const remove = button(L('remove'), () => act(remove, 'SaveDraft', row.id, change({remove: true})));
      remove.classList.add('caution');
      remove.prepend(ink('alert'));
      side.append(guard(remove, dirty));
    }
    side.append(guard(button(L('versions'), () => history({resource, scope: kind.kind, item: row.id})), leavingRow));
  }
  const id = make('input');
  Object.assign(id, {placeholder: L('id'), maxLength: 64});
  const add = button(L('add'), () => {
    const name = id.value.trim();
    if (!/^[\w-]+$/.test(name) || kind.integer && !/^\d+$/.test(name) || rows.some(row => row.id === name)) {
      id.focus();
      return fail(L('error_id'));
    }
    if (!leave(add, leavingRow())) return;
    table.select(name);
    id.value = '';
    id.removeAttribute('data-edited');
    edit({id: name});
    side.classList.add('dirty-draft');
    side.querySelector(':scope > p').textContent = L('unsaved');
    publishAll.disabled = true;
  });
  const list = pane('list contents', guard(button(L('back'), drawSettings), () => leavingRow() || !!id.value), heading(title), table.node, !kind.fixed && id, !kind.fixed && add);
  if (drafts.length > 1) list.append(publishAll);
  show(list, side);
  const again = rows.find(row => row.id === selected);
  if (again) { table.select(selected); edit(again); }
}

const shown = (state, value) => state && state !== 'set' ? L('state_' + state) : JSON.stringify(value ?? null);
function difference(item, before, after) {
  const line = make('p', 'change');
  line.append(make('span', 'path', fullName(item)), make('span', 'before', before),
    make('span', 'arrow', '→'), make('span', 'after', after));
  return line;
}
const fullName = item => [item.resource, item.scope, item.item].filter(Boolean).join('.');
async function history(filter) {
  const data = await core('GetSettingHistory', {limit: 50, ...filter});
  if (!data) return;
  const reason = make('input'), list = make('div', 'rows');
  Object.assign(reason, {placeholder: L('reason'), maxLength: 128});
  for (const version of data) {
    const row = make('div', 'version');
    row.append(make('p', '', ['#' + version.version, version.name || version.actor, version.at && new Date(version.at * 1000).toLocaleString(), version.reason].filter(v => v != null).join(' · ')));
    for (const change of version.changes || []) {
      row.append(difference(change, shown(change.oldState, change.old), shown(change.newState, change.new)));
    }
    if (version.changes?.some(change => change.state === 'live')) row.append(button(L('undo'), async () => {
      if (!requireReason(reason)) return;
      if (await core('RevertVersion', version.version, reason.value.trim())) { notice(L('saved')); history(filter); }
    }));
    list.append(row);
  }
  if (!data.length) list.append(emptyPage());
  show(pane('history', guard(button(L('back'), () => openSettings(true)), () => !!$('page').querySelector('.transfer.edited, input[data-edited]')), heading(L('versions')), reason, list));
}

function transfer() {
  const area = make('textarea'), reason = make('input'), out = make('div', 'slot');
  Object.assign(reason, {placeholder: L('reason'), maxLength: 128});
  const read = () => { try { return JSON.parse(area.value); } catch { fail(L('error_invalid')); } };
  show(pane('transfer', guard(button(L('back'), () => openSettings(true)), () => !!$('page').querySelector('.transfer.edited, input[data-edited]')), heading(L('transfer')), area,
    guard(button(L('export'), async () => {
      const data = await core('ExportSettings', null);
      if (!data) return;
      area.closest('.transfer').classList.remove('edited');
      area.value = JSON.stringify(data, null, 2);
      clip(area.value);
    }), () => area.closest('.transfer').classList.contains('edited')),
    button(L('check'), async () => {
      const data = read(), diff = data && await core('ImportSettings', data, '', true);
      if (!diff) return;
      out.replaceChildren(make('h3', '', L('changes') + ' ' + (diff.changes?.length || 0)), ...(diff.changes || []).map(item => difference(item, shown('set', item.old), shown('set', item.new))),
        make('h3', '', L('problems') + ' ' + (diff.problems?.length || 0)), ...(diff.problems || []).map(item => make('p', 'fault', fullName(item) + ': ' + (labels['error_' + item.code] || item.code) + ' ' + problem(item.detail || {}))));
    }), reason,
    button(L('import'), async () => {
      const data = read();
      if (!data) return;
      if (!requireReason(reason)) return;
      if (await core('ImportSettings', data, reason.value.trim(), false)) { notice(L('saved')); openSettings(); }
    }), out));
}

// ---- Problem log. Keep the list mounted while reading a trail or changing tools.
let logSession;
function stopLogs() {
  if (!logSession) return;
  logSession.dispose();
  logSession = null;
  ask('logsOff');
}
function openLogs() {
  stopLogs();
  const root = pane('logs'), bar = make('div', 'log-bar'), views = make('div', 'log-views');
  const main = make('div', 'log-main'), secondary = make('div', 'log-secondary');
  root.append(bar, main, secondary);
  show(root);
  const active = () => root.isConnected && logSession?.root === root;
  const numbers = new Intl.NumberFormat(document.documentElement.lang);
  const fmt = (key, value) => {
    if (value === 1 && labels[key + '_one']) return labels[key + '_one'];
    return L(key).replace('%s', typeof value === 'number' ? numbers.format(value) : value);
  };
  const named = (key, value) => labels['log_' + key + '_' + value] ?? value;
  const kind = value => value ? named('kind', value) : L('log_request');
  const code = value => String(value || '').replace(/^K-?(\d+)$/i, 'K-$1');
  const stamp = value => typeof value === 'number' ? new Date(value * 1000).toLocaleString(document.documentElement.lang) : value;
  function shortTime(at) {
    const date = new Date(at * 1000);
    const pad = n => String(n).padStart(2,'0');
    const day = date.toDateString() === new Date().toDateString() ? '' : pad(date.getDate())+'.'+pad(date.getMonth()+1)+' ';
    return day + pad(date.getHours()) + ':' + pad(date.getMinutes());
  }
  const who = row => [row.src != null && '#' + row.src, row.player].filter(Boolean).join(' ');
  const line = (...parts) => parts.filter(x => x !== '' && x != null && x !== false).join(' · ');
  const small = text => make('small', '', text);
  const paragraph = text => make('p', '', text);
  const input = (key, type = 'text') => {
    const node = make('input');
    node.type = type;
    node.placeholder = L(key);
    node.setAttribute('aria-label', L(key));
    return node;
  };
  const empty = key => {
    const node = make('p', 'vacant', L(key));
    node.prepend(ink(key === 'logs_missing' ? 'alert' : 'desk'));
    return node;
  };
  const choice = (key, value, options, change) => {
    const field = DDWZWidgets.field({kind:'select', label:L(key), words:words(), value,
      options:options.map(([value, label]) => ({value,label}))}, change);
    field.node.querySelector('.w-choice').setAttribute('aria-label', L(key));
    return field;
  };
  function dismiss(event) {
    root.querySelectorAll('.w-options:not([hidden])').forEach(menu => {
      if (!menu.parentNode.contains(event.target)) menu.parentNode.querySelector('.w-choice').click();
    });
  }
  root.addEventListener('pointerdown', dismiss);
  root.addEventListener('focusin', dismiss);
  let view, timer, pageRequest = 0, detailRequest = 0, subRequest = 0;
  let current, cursor, loading = false, missed = 0;
  const records = new Map(), pending = new Map();
  const query = {text:'', person:'', hours:0};
  const refresh = button(L('logs_refresh'), () => switchView(view, true));
  const updates = button('', () => missed ? fetchList() : flush());
  updates.className = 'log-updates';
  updates.hidden = true;
  const tabs = {problems:'problems', trail:'logs_trail', summary:'logs_overview', tools:'logs_tools'};
  for (const [key, label] of Object.entries(tabs)) {
    const tab = button(L(label), () => switchView(key));
    tab.dataset.view = key;
    views.append(tab);
  }
  bar.append(views, updates, refresh);
  const filters = make('div', 'log-filters'), searchBox = input('logs_search','search');
  const playerBox = input('logs_person','search');
  const kinds = ['lua','sql','denied','suspect','boot','error','warn','slow','timeout','shown'];
  const all = ['', L('all')];
  const seen = new Set();
  let toolsRequest, catalogue, failed = false;
  let resourceBox = choice('logs_resource','',[all],applyFilters);
  function updateResources() {
    const resources = catalogue || [...seen];
    const field = choice('logs_resource',resourceBox.get(),[all,...resources.map(r=>[r,r])],applyFilters);
    resourceBox.node.replaceWith(field.node);
    resourceBox = field;
  }
  function remember(items) {
    if (catalogue) return;
    const size = seen.size;
    for (const item of items) if (/^ddwz_[a-zA-Z0-9_]+$/.test(item.resource)) seen.add(item.resource);
    if (catalogue === null && size !== seen.size) updateResources();
  }
  const kindBox = choice('logs_kind','',[all,...kinds.map(k=>[k,kind(k)])], applyFilters);
  const stateBox = choice('logs_state','',[all,...['open','resolved'].map(s=>[s,named('state',s)])], applyFilters);
  const periods = [1,6,24,72,168,720].map(n=>[n,fmt('logs_hours',n)]);
  const period = choice('logs_since',0,[[0,L('all')],...periods],applyFilters);
  for (const field of [searchBox, playerBox]) {
    field.oninput = () => {
      clearTimeout(timer);
      timer = setTimeout(applyFilters,220);
    };
    field.onkeydown = event => {
      if (event.key === 'Enter') applyFilters();
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      if (field.value) {
        field.value = '';
        applyFilters();
      } else field.blur();
    };
  }
  const reset = button(L('logs_reset'), () => {
    searchBox.value = playerBox.value = '';
    resourceBox.set('');
    kindBox.set(''); stateBox.set(''); period.set(0);
    applyFilters();
  });
  filters.append(seek(searchBox),resourceBox.node,playerBox,kindBox.node,stateBox.node,period.node,reset);
  const split = make('div','log-split'), list = make('div','log-list'), rows = make('div','rows');
  const side = pane('log-file'), more = button(L('more_rows'), () => fetchList(cursor));
  more.hidden = side.hidden = true;
  list.append(rows,more);
  split.append(list,side);
  main.append(filters, split);
  function applyFilters() {
    clearTimeout(timer);
    query.text = searchBox.value.trim().replace(/\bK-?(\d+)\b/gi,'K$1');
    query.person = playerBox.value.trim();
    query.hours = period.get();
    for (const [key, value] of [['kind',kindBox.get()],['state',stateBox.get()],['resource',resourceBox.get()]]) {
      if (value) query[key] = value; else delete query[key];
    }
    fetchList();
  }
  function updateLine() {
    updates.hidden = view !== 'problems' || !(pending.size || missed);
    updates.textContent = [pending.size && fmt('logs_new',pending.size),missed && fmt('log_missed',missed)].filter(Boolean).join(' · ');
  }
  function stateLabel(issue) {
    return issue.returned && issue.state !== 'resolved' ? L('logs_again') : named('state',issue.state);
  }
  function paint(btn, issue) {
    btn.classList.toggle('solved',issue.state === 'resolved');
    btn.classList.toggle('returned',issue.state !== 'resolved' && !!issue.returned);
    btn.classList.toggle('frequent',issue.count >= 10000);
    const status = make('span','log-state',stateLabel(issue));
    status.prepend(make('span','',issue.state === 'resolved' ? '✓' : issue.returned ? '↺' : '◇'));
    btn.setAttribute('aria-current', current?.code === issue.code);
    btn.replaceChildren(make('span','log-code',code(issue.code)), make('span','log-kind',kind(issue.kind)),
      make('span','log-resource',issue.resource), make('span','log-message',issue.message),
      make('span','log-count',fmt('log_count',issue.count)), make('span','log-players',fmt('log_players',issue.players)),
      make('span','log-player',who(issue) || '–'), make('span','log-last',shortTime(issue.at)),status);
  }
  function put(issue, first = false) {
    let btn = records.get(issue.code);
    if (!btn) {
      btn = button('', event => {
        if (current?.code === issue.code) {
          if (!event.detail) side.querySelector('button').focus();
        } else if (leave(btn,dirtyNote())) openIssue(issue.code,!event.detail);
      });
      btn.dataset.key = issue.code;
      records.set(issue.code,btn);
      rows.querySelector('.vacant')?.remove();
      rows.append(btn);
    }
    paint(btn,issue);
    if (first && btn !== rows.firstChild) rows.prepend(btn);
  }
  // Preserve the selected row's position even when rows arrive ahead of it.
  function listAnchor() {
    const top = rows.scrollTop, row = records.get(current?.code);
    const offset = row && row.offsetTop - rows.offsetTop - top;
    const focused = rows.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    return () => {
      const selected = records.get(current?.code);
      if (current) rows.scrollTop = selected && offset != null ? selected.offsetTop - rows.offsetTop - offset : top;
      else rows.scrollTop = 0;
      if (focused) records.get(focused)?.focus({preventScroll:true});
    };
  }
  function flush() {
    const restore = listAnchor();
    remember(pending.values());
    [...pending.values()].reverse().forEach(issue => {
      put(issue,true);
      if (current?.code === issue.code) updateIssue(issue);
    });
    pending.clear();
    restore();
    if (document.activeElement === updates) (current ? side.querySelector('button') : refresh).focus({preventScroll:true});
    updateLine();
  }
  function stream(data) {
    if (!active() || failed) return;
    missed += data.missed || 0;
    const batch = new Map(data.items.map(issue=>[issue.code,issue]));
    // Merge by code while the reader has the list under the pointer or keyboard.
    for (const [key,issue] of pending) if (!batch.has(key)) batch.set(key,issue);
    pending.clear();
    batch.forEach((item,key)=>pending.set(key,item));
    if (!current && !loading && view === 'problems' && !rows.scrollTop && !rows.matches(':hover,:focus-within')) flush();
    else updateLine();
  }
  rows.onkeydown = event => {
    const target = {ArrowDown:'nextElementSibling',ArrowUp:'previousElementSibling'}[event.key];
    if (target) { event.preventDefault(); event.target[target]?.focus(); }
  };
  async function fetchList(after = '') {
    const id = ++pageRequest;
    failed = false;
    loading = more.disabled = true;
    if (!after) {
      pending.clear();
      missed = 0;
      updateLine();
    }
    let reason;
    const data = await ask('logs',{...query,cursor:after},(err,detail)=>{
      reason = line(err !== 'unavailable' && (labels['error_'+err] || err),detail && problem(detail));
      return true;
    });
    if (!active() || id !== pageRequest) return;
    loading = more.disabled = false;
    if (!data) {
      failed = true;
      records.clear();
      pending.clear();
      missed = 0;
      updateLine();
      const missing = empty('logs_missing');
      if (reason) missing.append(small(reason));
      rows.replaceChildren(missing);
      more.hidden = true;
      return;
    }
    const restore = listAnchor();
    if (!after) {
      records.clear();
      rows.replaceChildren();
    }
    remember(data.items);
    data.items.forEach(issue=>{
      put(issue);
      if (current?.code === issue.code) updateIssue(issue);
    });
    if (!after) restore();
    cursor = data.next;
    more.hidden = !cursor;
    if (!records.size) rows.replaceChildren(empty('logs_empty'));
    if (!current && pending.size && !after && !rows.matches(':hover') && view === 'problems') flush();
  }
  const dirtyNote = () => !!side.querySelector('input[data-edited]');
  function closeIssue() {
    detailRequest++;
    records.get(current?.code)?.setAttribute('aria-current','false');
    current = null;
    side.replaceChildren();
    side.hidden = true;
    split.classList.remove('reading');
  }
  function updateIssue(issue) {
    current = {...current,...issue};
    const solved = current.state === 'resolved';
    side.querySelector('.log-mark').textContent = L(solved ? 'log_reopen' : 'log_resolve');
    side.querySelector('.log-meta').textContent = line(kind(current.kind),named('side',current.side),
      who(current),fmt('log_count',current.count),fmt('log_players',current.players));
    side.querySelector('.log-dates').textContent = line(L('log_first')+' '+stamp(current.first), L('log_last')+' '+stamp(current.last),
      current.returned && L('log_returned'),current.by && fmt('log_marked_by',current.by));
    if (!dirtyNote()) side.querySelector('input').value = current.note || '';
  }
  async function openIssue(key,keyboard) {
    const request = ++detailRequest;
    const data = await ask('log',{code:key,cursor:''});
    if (!active() || view !== 'problems' || request !== detailRequest || !data?.issue) return;
    records.get(current?.code)?.setAttribute('aria-current','false');
    const issue = data.issue, back = guard(button(L('back'), () => {
      closeIssue();
      (records.get(key) || searchBox).focus();
    }),dirtyNote);
    const head = make('div','log-line'), mark = button('',()=>sendMark(true));
    mark.className = 'primary log-mark';
    head.append(heading(line(code(key),issue.resource)), back);
    const note = input('log_note'), save = button(L('save'),()=>sendMark(false));
    note.removeAttribute('placeholder');
    note.maxLength = 500;
    const controls = make('div','log-line log-notes');
    const label = make('label');
    label.append(small(L('log_note')),note);
    controls.append(label,save,mark);
    note.oninput = () => {
      note.toggleAttribute('data-edited',note.value !== (current.note || ''));
      save.classList.toggle('primary',dirtyNote());
      mark.classList.toggle('primary',!dirtyNote());
    };
    note.onkeydown = event => { if (event.key === 'Enter') save.click(); };
    const message = make('p','log-text',issue.message);
    message.tabIndex = 0;
    side.replaceChildren(head,make('p','log-meta'),make('p','log-dates'),message,
      paragraph(line(L('log_place'),issue.place)),controls);
    if (issue.trace) {
      const title = make('div','log-line'), trace = make('pre','log-trace',issue.trace);
      trace.tabIndex = 0;
      title.append(caption('notes',L('log_trace')),button(L('copy'),()=>clip(issue.trace)));
      side.append(title,trace);
    }
    const events = make('div','log-events'), next = button(L('more_rows'),async()=>{
      next.disabled = true;
      const result = await ask('log',{code:key,cursor:after});
      next.disabled = false;
      if (active() && next.isConnected && result) append(result);
    });
    let after;
    function append(result) {
      for (const item of result.items) events.append(eventRow(item,true));
      after = result.next;
      next.hidden = !after;
    }
    append(data);
    side.append(caption('ledger',L('log_entries')), events,next);
    updateIssue(issue);
    side.hidden = false;
    split.classList.add('reading');
    side.scrollTop = 0;
    const selected = records.get(key);
    selected?.setAttribute('aria-current','true');
    selected?.scrollIntoView({block:'nearest'});
    if (keyboard) back.focus({preventScroll:true});
    async function sendMark(toggle) {
      const args = {code:key,note:note.value};
      if (toggle) args.state = current.state === 'resolved' ? 'open' : 'resolved';
      note.disabled = mark.disabled = save.disabled = true;
      const result = await ask('logMark',args);
      note.disabled = mark.disabled = save.disabled = false;
      if (!active() || !result) return;
      pending.delete(key);
      updateLine();
      const remove = query.state && result.state !== query.state;
      if (remove) {
        records.get(key)?.remove();
        records.delete(key);
        if (!records.size) rows.replaceChildren(empty('logs_empty'));
      } else if (records.has(key)) put(result);
      if (!side.contains(note)) return;
      note.removeAttribute('data-edited');
      if (remove) closeIssue();
      else { updateIssue(result); note.oninput(); }
      notice(L('saved'));
    }
  }


  function eventRow(item, link) {
    const row = make('div','log-event');
    const info = make('div','log-line');
    const time = shortTime(item.at);
    info.append(small(link ? line(time,who(item)) : line(time,code(item.code),kind(item.kind),item.resource,who(item))));
    if (link && item.operation) {
      const jump = button(line(L('logs_trail'),item.operation),()=>switchView('trail',false,item.operation));
      jump.className = 'log-jump';
      jump.title = L('log_trail');
      info.append(jump);
    }
    row.append(info);
    const text = line(item.name,item.message);
    const extra = item.detail && Object.keys(item.detail).length;
    if (!link && text) row.append(paragraph(text));
    if (extra || (link && text)) {
      const details = make('details');
      details.append(make('summary','',L('logs_detail')));
      if (link && text) details.append(paragraph(text));
      if (extra) details.append(make('pre','log-trace',JSON.stringify(item.detail,null,2)));
      row.append(details);
    }
    return row;
  }
  const operation = input('log_operation');
  async function trail() {
    const title = heading(L('log_trail')), toolbar = make('div','log-line'), events = make('div','log-events');
    const find = button(L('logs_show'),trail);
    find.className = 'primary';
    operation.onkeydown = event => { if (event.key === 'Enter') find.click(); };
    toolbar.append(operation,find);
    secondary.replaceChildren(title,toolbar,events);
    const id = ++subRequest;
    if (!operation.value.trim()) return operation.focus();
    const data = await ask('logTrail',{operation:operation.value.trim()});
    if (!active() || id !== subRequest || !data) return;
    const missing = data.missing || [];
    if (missing.length) events.append(make('p','fault',fmt('log_trail_missing',missing.join(', '))));
    for (const item of [...data.items].sort((a,b)=>a.at-b.at)) events.append(eventRow(item,false));
    if (!data.items.length) events.append(empty('logs_empty'));
  }
  const summaryPeriod = choice('logs_since',24,periods,summary);
  async function summary() {
    const id = ++subRequest;
    const top = make('div','log-line'), columns = make('div','log-columns');
    top.append(heading(L('log_summary')),summaryPeriod.node);
    secondary.replaceChildren(top,columns);
    const data = await ask('logSummary',{hours:Math.max(1,summaryPeriod.get())});
    if (!active() || id !== subRequest || !data) return;
    top.insertBefore(small(line(L('log_state_open'),data.open)),summaryPeriod.node);
    function table(id, entries, fields) {
      return DDWZWidgets.table({id, rows:entries,words:words(),
        columns:fields.map(([key,label,format])=>({key,label:L(label),format}))}).node;
    }
    const resources = [...data.resources].sort((a,b)=>b.count-a.count);
    const totals = Object.entries(data.kinds).map(([type,count])=>({type,count})).sort((a,b)=>b.count-a.count);
    columns.append(table('resource',resources,[['resource','logs_resource'],['count','count',numbers.format],['issues','problems',numbers.format],['last','log_last',stamp]]),
      table('type',totals,[['type','logs_kind',kind],['count','count',numbers.format]]));
  }
  async function toolsView(reload = false) {
    const id = ++subRequest;
    secondary.replaceChildren();
    if (reload || catalogue === null) toolsRequest = ask('logTools');
    const data = await toolsRequest;
    if (!active() || id !== subRequest || !data) return;
    if (!data.ready) return secondary.append(empty('logs_missing'));
    const columns = make('div','log-columns log-tools');
    const left = make('div','log-tool'), right = make('div','log-tool');
    columns.append(left,right);
    secondary.append(columns);
    const number = (key,min,max,value) => Editor.field({kind:'number',integer:true,label:L(key),min,max,value,required:true,words:words()}).node;
    const source = number('logs_src',1), minutes = number('minute',1,1440,30);
    const value = field => field.querySelector('input').valueAsNumber;
    const resource = choice('logs_resource',data.resources[0],data.resources.map(r=>[r,r]),chooseResource);
    const level = choice('log_level','',[['',L('log_level_default')],...['error','warn','info','verbose','debug'].map(k=>[k,named('level',k)])]);
    const duration = number('logs_duration',0,1440,0);
    function chooseResource(key) {
      resource.set(key);
      level.set(data.levels.find(item=>item.resource===key)?.level || '');
    }
    chooseResource(resource.get());
    let busy = false;
    async function send(method,args) {
      if (busy) return;
      busy = true;
      const done = await ask(method,args);
      busy = false;
      if (!active() || id !== subRequest || !done) return;
      notice(L('saved'));
      toolsView(true);
    }
    function formRow(label, fields, run) {
      const row = make('form','log-line');
      row.noValidate = true;
      row.append(...fields,make('button','primary',L(label)));
      row.onsubmit = event => {
        event.preventDefault();
        const bad = Editor.invalid(row);
        if (bad) return focusError(bad);
        run();
      };
      return row;
    }
    left.append(heading(L('log_watched')),formRow('log_watch',[source,minutes],()=>send('logWatch',{src:value(source),minutes:value(minutes)})));
    right.append(heading(L('log_level')),small(line(L('log_level_default'),named('level',data.common))));
    if (data.resources.length) right.append(formRow('apply',[resource.node,level.node,duration],()=>{
      const args = {resource:resource.get(),minutes:value(duration)};
      if (level.get()) args.level = level.get();
      send('logLevel',args);
    }));
    const until = item => item.ends ? line(L('log_until'),stamp(item.ends)) : L('log_forever');
    const watched = make('div','rows'), levels = make('div','rows');
    for (const item of data.watched) {
      const row = make('div','log-line'), pair = make('div');
      pair.append(make('p','name',who(item)),small(line(item.by,until(item))));
      row.append(pair,button(L('log_unwatch'),()=>send('logUnwatch',{ref:item.ref})));
      watched.append(row);
    }
    for (const item of data.levels) {
      const row = button('',()=>{ chooseResource(item.resource); resource.node.querySelector('.w-choice').focus(); });
      row.append(make('span','name',item.resource),small(named('level',item.level)),small(until(item)));
      levels.append(row);
    }
    for (const box of [watched,levels]) if (!box.childElementCount) box.append(make('p','w-empty',L('empty')));
    left.append(watched);
    right.append(levels);
  }
  function switchView(next, reload = false, op) {
    const previous = view;
    view = next;
    notice();
    subRequest++;
    main.hidden = view !== 'problems';
    secondary.hidden = !main.hidden;
    secondary.className = 'log-secondary log-' + view;
    secondary.scrollTop = 0;
    secondary.replaceChildren();
    for (const tab of views.children) tab.setAttribute('aria-current',tab.dataset.view === next);
    updateLine();
    if (view === 'problems') {
      if (!previous || reload) applyFilters();
    } else if (view === 'trail') {
      if (op) operation.value = op;
      trail();
    } else if (view === 'summary') {
      if (!reload) summaryPeriod.set(query.hours || 24);
      summary();
    } else toolsView(reload);
  }
  logSession = {root,stream,dispose:()=>clearTimeout(timer),back() {
    if (view !== 'problems') switchView('problems');
    else if (current) {
      if (leave(side,dirtyNote())) {
        const selected = records.get(current.code);
        closeIssue();
        (selected || searchBox).focus();
      }
    } else return false;
    return true;
  }};
  toolsRequest = ask('logTools',{},()=>true);
  toolsRequest.then(data=>{
    if (!active()) return;
    const resources = data?.resources?.filter(r=>/^ddwz_[a-zA-Z0-9_]+$/.test(r));
    catalogue = resources?.length ? resources : null;
    updateResources();
  });
  switchView('problems');
}


// ---- Shell
async function start(first) {
  desk = await ask('desk') || {};
  const items = desk.duty ? ['players', desk.reports && 'reports', 'world', desk.history && 'ledger', desk.bans && 'bans', 'settings', desk.logs === true && 'logs'].filter(Boolean) : [];
  if (section === 'settings' && (!desk.duty || first?.key)) ask('settingsOff');
  if (logSession && (!items.includes('logs') || first?.key)) stopLogs();
  if (section === 'logs' && (!items.includes('logs') || first?.key)) section = 'players';
  const shift = button(L(desk.duty ? 'off_shift' : 'shift'), async () => {
    if (saving || !leave(shift)) return;
    const fresh = await ask('desk');
    if (fresh && await ask('act', {key: fresh.key, action: 'shift', args: {}})) { stopLogs(); clearEdits(); start(); }
  });
  $('desk').classList.toggle('off', !desk.duty);
  $('title').textContent = L('desk');
  shift.prepend(ink('shift'));
  const exit = button(L('exit'), () => { if (!saving && leave(exit)) { stopLogs(); ask('close'); } });
  exit.prepend(make('kbd', '', L('escape_key')));
  $('commands').replaceChildren(shift, exit);
  $('nav').replaceChildren(...items.map(id => {
    const node = button(L(id), () => {
      if (saving || !leave(node)) return;
      if (section === 'settings' && id !== 'settings') ask('settingsOff');
      stopLogs();
      ++playerRequest;
      clearEdits();
      section = id;
      pageNumber = 1;
      notice();
      start();
    });
    node.prepend(ink(id));
    node.setAttribute('aria-current', id === section);
    return node;
  }));
  if (!desk.duty) return show();
  if (first?.key) {
    section = 'players';
    const found = await ask('detail', {key: first.key, src: first.peer});
    await pages.players();
    if (found) replaceDetail(found);
  } else pages[items.includes(section) ? section : 'players']();
}
addEventListener('keydown', event => {
  if (event.key !== 'Escape' || $('desk').hidden) return;
  event.preventDefault();
  if (event.repeat || saving) return;
  if (logSession?.back()) return;
  const form = $('page').querySelector('form.action');
  if (form) {
    if (!leave(form, form.classList.contains('edited'))) return;
    const slot = form.closest('.slot');
    if (slot) {
      const opened = slot.parentNode.querySelector('.opened');
      opened?.classList.remove('opened');
      slot.replaceChildren();
      opened?.focus();
    } else if (form.closest('.bans')) pages.bans();
    else pages.reports();
    notice();
    return;
  }
  if (leave($('desk'))) { stopLogs(); ask('close'); }
});

const messages = {
  setup(data) { labels = data.labels; document.documentElement.lang = data.language; },
  open(data) { $('desk').hidden = false; notice(); start(data); },
  logs(data) { logSession?.stream(data); },
  close() { stopLogs(); $('desk').hidden = true; ++playerRequest; clearEdits(); waiting = null; show(); },
  placed(value) { $('desk').hidden = false; waiting?.(value || undefined); waiting = null; },
  // Somebody else saved. Unsaved edits stay, and a stale one is refused by the server.
  changed(resource) { if (section === 'settings' && !saving && !unsaved() && $('page').querySelector('.settings')) openSettings(); else fail(L('changed_elsewhere') + ' ' + bare(resource)); }
};
addEventListener('message', ({data}) => messages[data.action]?.(data.data));
if (inGame) fetch('https://' + GetParentResourceName() + '/ready', {method: 'POST', body: '{}'});
else if (new URLSearchParams(location.search).has('demo')) load('sample.js');
