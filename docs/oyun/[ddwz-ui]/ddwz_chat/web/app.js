const $ = id => document.getElementById(id);
const post = (name, data = {}) => inGame && fetch('https://' + GetParentResourceName() + '/' + name, {
  method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(data)
}).catch(() => {});
const make = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text; // Never markup.
  return node;
};

const keep = 300, page = 50, closedRows = 8, stay = 10000; // Lines in memory, drawn at once, drawn when closed, shown for.
const groups = {near: ['near', 'me', 'scene']}; // Tabs that collect more than one channel.
const writable = ['near', 'ooc', 'house', 'role', 'staff'];
let labels = {}, limit = 200, view = {size: 100, shade: 70, stamps: true, mode: 'auto'};
let channels = [{id: 'near'}], tab = 'all', open = false, drawn = page;
let lines = [], past = [], at = -1, draft = '', kept = '', chosen = false, // kept: words of a box that was closed unsent.
  commands = new Map(), tips = [], picked = 0;
const unread = new Set();

// Keep the last baseline in view when a drawer reduces the reading area.
// Leave the scroll position alone when reading earlier messages.
let logHeight = 0;
new ResizeObserver(([{target: log}]) => {
  const height = log.clientHeight;
  if (height < logHeight && log.scrollHeight - log.scrollTop <= logHeight + 1) {
    log.scrollTop = log.scrollHeight;
  }
  logHeight = height;
}).observe($('log'));

const titleOf = id => channels.find(c => c.id === id)?.label || labels[id] || id;
const target = () => writable.includes(tab) ? tab : 'near';
const belongs = (line, id) => id === 'all' || (groups[id] || [id]).includes(line.channel)
  || id === 'system' && line.channel === 'announce';

function row(line) {
  const node = make('div', 'line ' + line.channel);
  const mark = $('marks').content.getElementById('ink-' + line.channel);
  if (mark) {
    const icon = mark.cloneNode(true);
    icon.removeAttribute('id');
    node.append(icon);
  }
  if (view.stamps) node.append(make('time', '', line.time));
  if (!['near', 'me', 'scene', 'system'].includes(line.channel)) node.append(make('small', '', titleOf(line.channel)));
  const name = line.name || (line.src ? labels.stranger + ' ' + line.src : '');
  if (line.channel === 'scene') node.append(line.text + ' (' + name + ')');
  else {
    if (name) node.append(make('b', '', line.channel === 'ooc' ? name + ' · ' + line.src : name));
    node.append(line.text);
  }
  node.style.setProperty('--stay', Math.max(0, stay - (Date.now() - line.at)) + 'ms');
  return node;
}

function draw() {
  const log = $('log');
  const now = Date.now();
  let list = open ? lines.filter(l => belongs(l, tab)).slice(-drawn) : lines.slice(-closedRows);
  if (!open && view.mode === 'hidden') list = [];
  if (!open && view.mode === 'auto') list = list.filter(l => now - l.at < stay);
  log.replaceChildren(...list.map(row));
  if (open && !list.length) log.append(make('p', 'none', labels.empty));
  log.scrollTop = log.scrollHeight;
}

function add(data) {
  const now = new Date();
  const line = {...data, at: Date.now(), time: now.toTimeString().slice(0, 5)};
  lines.push(line);
  if (lines.length > keep) lines.shift();
  if (!open) {
    if (view.mode === 'hidden') return;
    const log = $('log');
    log.append(row(line));
    while (log.childElementCount > closedRows) log.firstElementChild.remove();
    log.scrollTop = log.scrollHeight;
    return;
  }
  if (!belongs(line, tab)) {
    const home = channels.find(c => c.id !== 'all' && belongs(line, c.id));
    unread.add(home ? home.id : 'system');
    return drawTabs();
  }
  const log = $('log'), bottom = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
  log.querySelector('.none')?.remove();
  log.append(row(line));
  if (!bottom) return void drawn++; // Older lines are counted from the newest one.
  while (log.childElementCount > drawn) log.firstElementChild.remove();
  log.scrollTop = log.scrollHeight;
}

// Older lines join only when somebody scrolls up to them.
$('log').addEventListener('scroll', () => {
  const log = $('log');
  if (!open || log.scrollTop > 0) return;
  const all = lines.filter(l => belongs(l, tab));
  if (drawn >= all.length) return;
  const more = all.slice(Math.max(0, all.length - drawn - page), all.length - drawn), height = log.scrollHeight;
  drawn += page;
  log.prepend(...more.map(row));
  log.scrollTop = log.scrollHeight - height;
});

const tabs = () => ['all', ...channels.map(c => c.id), 'system'];
function drawTabs() {
  $('tabs').classList.toggle('wide', tabs().some(id => titleOf(id).length > 10));
  $('tabs').replaceChildren(...tabs().map(id => {
    const button = make('button', unread.has(id) ? 'new' : '', titleOf(id));
    button.type = 'button';
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-selected', id === tab);
    button.onclick = () => choose(id);
    return button;
  }));
  $('chip').textContent = titleOf(target());
  $('box').classList.toggle('long', $('chip').textContent.length > 10);
}
function choose(id) {
  tab = id;
  at = -1;
  drawn = page;
  unread.delete(id);
  drawTabs();
  draw();
  $('text').focus();
}

function apply() {
  const root = document.documentElement.style;
  root.setProperty('--size', view.size);
  root.setProperty('--shade', view.shade / 100);
  document.body.classList.toggle('fade', view.mode === 'auto');
  document.body.classList.toggle('unstamped', !view.stamps);
  document.body.classList.toggle('large', view.size > 115);
}
function change(key, value) {
  view[key] = value;
  apply();
  draw();
  post('view', view);
}
function drawView() {
  const field = (key, input) => {
    const label = make('label', '', labels[key]);
    label.append(input);
    return label;
  };
  const slider = (key, min, max) => {
    const input = make('input');
    Object.assign(input, {type: 'range', min, max, step: 5, value: view[key]});
    input.oninput = () => { view[key] = Number(input.value); apply(); };
    input.onchange = () => change(key, Number(input.value));
    return field(key, input);
  };
  const stamps = make('input');
  Object.assign(stamps, {type: 'checkbox', checked: view.stamps});
  stamps.onchange = () => change('stamps', stamps.checked);
  const modes = make('span');
  for (const mode of ['auto', 'always', 'hidden']) {
    const button = make('button', '', labels[mode]);
    button.type = 'button';
    button.setAttribute('aria-pressed', view.mode === mode);
    button.onclick = () => { change('mode', mode); drawView(); };
    modes.append(button);
  }
  $('view').replaceChildren(slider('size', 80, 140), slider('shade', 0, 100), field('stamps', stamps), field('mode', modes));
}
$('gear').onclick = () => {
  $('view').hidden = !$('view').hidden;
  $('gear').setAttribute('aria-expanded', !$('view').hidden);
  if (!$('view').hidden) drawView();
  $('text').focus();
};

function count() {
  const size = [...$('text').value].length;
  $('left').textContent = size > limit - 40 ? limit - size : '';
  $('left').className = size > limit ? 'over' : '';
  return size;
}
function suggest() {
  const value = $('text').value, box = $('tips');
  tips = [];
  if (value.startsWith('/')) {
    const [name, ...words] = value.split(' '), exact = commands.get(name.toLowerCase());
    if (words.length && exact) tips = [exact];
    else if (!words.length) {
      tips = [...commands.values()].filter(c => c.name.toLowerCase().startsWith(name.toLowerCase()))
        .sort((a, b) => a.name.localeCompare(b.name)).slice(0, 5);
    }
    picked = Math.min(picked, Math.max(0, tips.length - 1));
    const step = Math.max(0, words.length - 1);
    box.replaceChildren(...tips.map((command, i) => {
      const node = make('button', 'tip');
      node.type = 'button';
      node.setAttribute('aria-selected', i === picked);
      node.append(make('b', '', command.name));
      const params = command.params || [];
      params.forEach((p, n) => node.append(make('i', words.length && n === Math.min(step, params.length - 1) ? 'now' : '', p.name)));
      const hint = words.length && params[Math.min(step, params.length - 1)]?.help || command.help;
      if (hint) node.append(make('p', '', hint));
      node.onclick = () => complete(command);
      return node;
    }));
  }
  box.hidden = !tips.length;
}
function complete(command) {
  chosen = false;
  const words = $('text').value.split(' ').slice(1);
  $('text').value = command.name + ' ' + words.join(' ');
  $('text').focus();
  suggest();
}

function show() {
  open = true;
  at = -1;
  picked = 0;
  chosen = false;
  drawn = page;
  if (!tabs().includes(tab)) tab = 'all';
  document.body.classList.add('open');
  $('text').value = kept;
  count();
  suggest();
  drawTabs();
  draw();
  $('text').focus();
}
function hide() {
  open = false;
  document.body.classList.remove('open');
  $('tips').hidden = $('view').hidden = true;
  $('gear').setAttribute('aria-expanded', false);
  $('text').blur();
  unread.clear();
  draw();
}
const cancel = () => { kept = $('text').value; hide(); post('cancel'); };
function send() {
  const text = $('text').value.trim();
  if (!text) return cancel();
  if (count() > limit) return;
  if (past[0]?.text !== text || past[0].to !== target()) past.unshift({text, to: target()});
  past.length = Math.min(past.length, 30);
  kept = '';
  hide();
  post('send', {channel: target(), text});
}

function recall(step) {
  const mine = past.filter(p => p.to === target() || p.text.startsWith('/')); // Words for the house never come back in another channel.
  if (at + step < -1 || at + step >= mine.length) return;
  if (at === -1) draft = $('text').value;
  at += step;
  $('text').value = at === -1 ? draft : mine[at].text;
  count();
  suggest();
}
addEventListener('keydown', event => {
  if (!open) return void (event.key === 'Escape' && post('cancel')); // A key heard while closed means the game still lends the focus.
  const list = tips.length > 1;
  if (event.key === 'Escape') cancel();
  else if (event.key === 'Enter') chosen && tips.length && !$('text').value.includes(' ') ? complete(tips[picked]) : send();
  else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    const up = event.key === 'ArrowUp';
    if (list && at === -1) { picked = (picked + (up ? tips.length - 1 : 1)) % tips.length; chosen = true; suggest(); }
    else recall(up ? 1 : -1);
  } else if (event.key === 'Tab') {
    if (tips.length) complete(tips[picked]);
    else {
      const all = tabs();
      choose(all[(all.indexOf(tab) + (event.shiftKey ? all.length - 1 : 1)) % all.length]);
    }
  } else return;
  event.preventDefault();
});
$('text').addEventListener('input', () => { at = -1; picked = 0; chosen = false; count(); suggest(); });
// A click on the game world closes the box. A click inside keeps the text selected.
addEventListener('mousedown', event => { if (open && !$('chat').contains(event.target)) cancel(); });

const actions = {
  setup(data) {
    labels = data.labels;
    limit = data.limit;
    if (data.view) Object.assign(view, data.view);
    document.documentElement.lang = data.language;
    $('text').placeholder = labels.placeholder;
    $('gear').title = labels.settings;
    apply();
    drawTabs();
  },
  channels(list) {
    channels = list;
    if (!tabs().includes(tab)) { // Words meant for a lost channel must not reach another one.
      tab = 'all';
      $('text').value = kept = '';
      count();
      suggest();
      if (open) draw();
    }
    drawTabs();
  },
  line: add,
  suggest(list) { for (const c of list) if (c?.name) commands.set(c.name.toLowerCase(), c); if (open) suggest(); },
  forget(name) { commands.delete(String(name).toLowerCase()); },
  clear() { lines = []; unread.clear(); draw(); drawTabs(); },
  leave() { past = []; tab = 'all'; channels = [{id: 'near'}]; draft = kept = $('text').value = ''; actions.clear(); }, // Nothing of this character stays.
  cover(on) { document.body.classList.toggle('cover', on && !open); },
  corner(height) { document.documentElement.style.setProperty('--top', Math.min(40, Math.max(20, height * 100 + 1.5)) + 'vh'); }, // Below what the HUD keeps up there.
  open: show,
  close() { if (open) hide(); }
};
addEventListener('message', ({data}) => actions[data.action]?.(data.data));
post('ready');
