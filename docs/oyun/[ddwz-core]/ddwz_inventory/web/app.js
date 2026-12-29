// Draws the bags of bags.js and turns the mouse, the keys and the gamepad into intents.
const size = [25, 15]
let spells = null, key = '', shown = false
let selected = { side: 0 }, count = 1, category = 'all', offsets = [0, 0], query = ''
let people = null, faces = 0, aimed = -1, swapping = false, offer = null, drag = null, menu = null, clearing, pictured = ''

const t = (name, ...args) => args.reduce((text, value) => text.replace(/%[sd]/, () => value), setup.text[name] || name)
const percent = value => t('percent', Math.floor(value)).replace('%%', '%')
const esc = text => String(text ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
const fmt = value => Number(value).toLocaleString(setup.language === 'tr' ? 'tr-TR' : 'en-GB', { maximumFractionDigits: 3 })
const kilos = grams => t('kilograms', fmt(grams / 1000))
const k = name => `<kbd>${esc(name)}</kbd>`
const arc = () => art('arc', '#efc889')
const smudge = () => art('smudge', '#efc889', 500, 35)

const current = () => item(selected.side, selected.slot)
const other = () => !bags[1].ground
const drops = () => bags[1].ground || bags[1].id.startsWith('drop:')
const lower = text => text.toLocaleLowerCase(setup.language)

async function post(name, data = {}) {
  if (window.lab) return window.lab(name, data)
  const answer = await fetch(`https://${GetParentResourceName()}/${name}`, { method: 'POST', body: JSON.stringify(data) })
  return answer.json()
}

function notify(text) {
  clearTimeout(clearing)
  $('notice').textContent = text
  clearing = setTimeout(() => { $('notice').textContent = '' }, 2000)
}

// Drawing

const broken = new Set() // Pictures that do not exist.
function image(one) {
  const def = info(one)
  return def.image && !broken.has(def.image) ? `<img class="prop" draggable="false" src="${esc(def.image)}" alt="${esc(def.label)}">`
    : `<i class="prop fallback">${esc(def.label.slice(0, 2))}</i>`
}

function rows(side) {
  const slots = []
  for (let slot = 1; slot <= bags[side].slots; slot++) {
    const one = item(side, slot)
    if (query && !(one && lower(called(one)).includes(query))) continue
    if (side || category === 'all' || one && info(one).group === category) slots.push(slot)
  }
  return slots
}

function page(side) {
  const all = rows(side), last = Math.max(0, Math.ceil(all.length / size[side]) - 1) * size[side]
  offsets[side] = Math.max(0, Math.min(offsets[side], last))
  return all.slice(offsets[side], offsets[side] + size[side])
}

const first = side => page(side).find(slot => item(side, slot))

function select(side, slot) {
  selected = { side, slot }
  count = 1
  people = null
}

function turn(side, step) {
  const start = offsets[side]
  offsets[side] += size[side] * step
  const slot = first(side)
  if (start === offsets[side]) return
  if (selected.side === side && !drag) select(side, slot)
  render()
  enter(view.querySelector(`[data-side="${side}"] .pockets`), 26 * step)
}

function pages(side) {
  const total = rows(side).length
  if (total <= size[side]) return ''
  const at = offsets[side], end = Math.min(at + size[side], total)
  return `<div class="pages" data-key="pages">
    <button data-turn="-1" aria-label="${t('previous')}" ${at ? '' : 'disabled'}>‹</button>
    ${at + 1}–${end} / ${total}
    <button data-turn="1" aria-label="${t('next')}" ${end === total ? 'disabled' : ''}>›</button>
  </div>`
}

function wear(one) {
  let left = one.durability
  if (left > 100 && info(one).decay) left = (left - Date.now() / 1000) / info(one).decay * 100
  else if (left === undefined || left > 100) return ''
  return `<i class="wear${left < 25 ? ' low' : ''}" style="width:${Math.max(0, Math.min(100, left)) / 2}%"></i>`
}

// Slots of the belt show their key, slots that take one sort of item show its name.
function corner(side, slot, one) {
  const lock = one && shut(one) ? `<span>${t('locked')}</span>` : ''
  if (side) return lock
  const place = setup.quick.indexOf(slot)
  if (place >= 0) return k(setup.keys[place]) + lock
  if (lock) return lock
  return setup.fitted[slot] && !one ? `<span>${t('slot_' + setup.fitted[slot])}</span>` : ''
}

function grid(side) {
  const slots = page(side)
  if (!slots.length) return `<p class="none" data-key="none">${t('search_none')}</p>`
  return `<div class="pockets" data-key="pockets">${slots.map(slot => {
    const one = item(side, slot), active = one && selected.side === side && selected.slot === slot
    const fit = !side && setup.fitted[slot]
    const title = one ? `${called(one)} ${one.left ? `${one.left}/${one.whole}` : `× ${fmt(one.count)}`}` : fit ? t('slot_' + fit) : t('empty')
    const moving = drag && drag.ghost && drag.side === side && drag.slot === slot
    return `<button data-key="${side}:${slot}" data-slot="${slot}" class="pocket${active ? ' active' : ''}${one ? '' : ' vacant'}${moving ? ' moving' : ''}${one && shut(one) ? ' shut' : ''}"${one ? ` data-rarity="${info(one).rarity}"` : ''} aria-label="${esc(title)}">
      ${active ? arc() : ''}${one ? image(one) : ''}${corner(side, slot, one)}
      ${one && one.left ? `<b>${one.left}/${one.whole}</b>` : one && one.count > 1 ? `<b>${fmt(one.count)}</b>` : ''}${one ? wear(one) : ''}
    </button>`
  }).join('')}</div>`
}

const shut = one => limits[one.name]
const tied = one => Boolean(info(one).keep || one.bound) // Never leaves this student.
const rare = one => {
  const rank = info(one).rarity
  return rank && rank !== 'common' ? `<em style="font-style:normal;color:${esc(setup.rarities[rank])}">${t('rarity_' + rank)}</em>` : ''
}

// The conditions of an item. The ones this student misses are marked.
function demands(one) {
  const known = info(one).needs || [], missing = shut(one) || []
  const all = known.concat(missing.filter(key => !known.some(need => need.key === key)).map(key => ({ key, text: t('need_' + key) })))
  if (!all.length) return ''
  return `${esc(t('needs'))} ${all.map(need => missing.includes(need.key) ? `<b data-missing style="all:unset;color:#efb499">${esc(need.text)}</b>` : esc(need.text)).join(' · ')}`
}

function facts(one) {
  const lines = []
  if (one.wood) lines.push(t('wood_' + one.wood), t('core_' + one.core), t('centimetres', one.length))
  if (one.left) lines.push(t('fact_left', one.left, one.whole))
  if (one.quality !== undefined) lines.push(`${t('fact_quality')} ${percent(one.quality)}`)
  if (one.durability > 100) {
    const hours = Math.max(0, one.durability - Date.now() / 1000) / 3600
    lines.push(`${t('fact_fresh')} ${hours >= 1 ? t('hours', Math.floor(hours)) : t('minutes', Math.ceil(hours * 60))}`)
  } else if (one.durability !== undefined) lines.push(`${t('fact_condition')} ${percent(one.durability)}`)
  if (one.contents) lines.push(`${t('fact_contents')} ${kilos(one.contents)}`)
  if (info(one).keep || one.bound) lines.push(t('fact_bound'))
  if (one.sign) lines.push(t('signed', one.sign))
  if (info(one).ways) lines.push(info(one).ways)
  const line = lines.join(' · ')
  return line.charAt(0).toLocaleUpperCase(setup.language) + line.slice(1)
}

function primary(one) {
  if (offer) return offer.ask === 'invite' ? 'offer' : 'accept'
  if (selected.side) return 'take'
  if (one.container) return bags[1].id === one.container ? 'close' : 'container'
  if (info(one).mystery) return info(one).mystery
  if (one.usable || info(one).usable) return 'use'
  if (!info(one).fit) return
  return setup.fitted[selected.slot] ? 'unwear' : 'wear'
}

function portion(one) {
  return `<div class="portion" data-key="portion">
    <label for="quantity">${t('quantity')}</label>
    <button data-amount="-1" aria-label="${t('less')}" ${count === 1 ? 'disabled' : ''}>−</button>
    <input id="quantity" inputmode="numeric" maxlength="9" value="${count}">
    <button data-amount="1" aria-label="${t('more')}" ${count === one.count ? 'disabled' : ''}>+</button>
    <button data-amount="0" ${count === one.count ? 'disabled' : ''}>${t('group_all')}</button>
  </div>`
}

function receivers() {
  const near = people.slice(faces, faces + 4)
  return `<div class="people${near.length > 2 ? ' many' : ''}" data-key="people"><small>${t(swapping ? 'trade' : 'give')} &nbsp; · &nbsp; ×${count}${people.length > 4 ? ` &nbsp; · &nbsp; ${faces + 1}–${faces + near.length} / ${people.length}` : ''}</small>
    ${near.map((one, index) => `<button data-person="${index}"${index === aimed ? ' class="landing"' : ''}>${k(index + 1)}${esc(one.label)} <span>${t('metres', fmt(one.distance.toFixed(1)))}</span></button>`).join('')}
    <button data-command="trade">${k('T')}${t(swapping ? 'give' : 'trade')}</button>
    <button data-command="close">${k('Esc')}${t('cancel')}</button></div>`
}

function actions(one) {
  if (people) return receivers()
  const name = primary(one)
  const line = (command, letter, text) => `<button data-command="${command}">${k(letter)}${t(text)}</button>`
  return portion(one) + `<div class="commands" data-key="commands">
    ${name ? line('primary', 'F', name) : ''}
    ${selected.side || tied(one) ? '' : line('give', 'G', 'give')}${selected.side || info(one).keep || one.bound && drops() ? '' : line('transfer', 'X', drops() ? 'drop' : 'store')}
  </div>`
}

function card(one, kind, text, below) {
  const name = called(one), tint = info(one).rarity && info(one).rarity !== 'common' ? setup.rarities[info(one).rarity] : '#d6b37a'
  return `<article class="focus-item" data-key="focus">
    <div class="exhibit">${art('fern', tint, 600, 650)}${art('fern', '#b6ccab', 600, 650)}${image(one)}</div>
    <small>${kind} &nbsp; · &nbsp; ×${fmt(one.count)}</small>
    <h2 class="${name.length > 16 ? 'long' : ''}" title="${esc(name)}">${esc(name)}</h2><p>${esc(text)}${demands(one) ? (/[.!?]$/.test(text) ? ' ' : '. ') + demands(one) : ''}</p>
    ${below}
  </article>`
}

// The other student's item stays in the middle until this one answers.
function question() {
  const mine = offer.ask === 'invite' ? selected.side === 0 && current() : offer.give
  const usable = mine && !tied(mine)
  const text = usable ? `${t('you_give')}: ${called(mine)} × ${offer.ask === 'invite' ? count : mine.count}` : t('pick')
  return `<i class="clock" data-key="${esc(offer.id + offer.ask)}"></i>` + card(offer.get, esc(t('trade_with', offer.from)), [facts(offer.get), text].filter(Boolean).join(' · '),
    `${offer.ask === 'invite' && usable ? portion(mine) : ''}<div class="commands" data-key="commands">
      <button data-command="primary" ${usable ? '' : 'disabled'}>${k('F')}${t(primary())}</button>
      <button data-command="close">${k('Esc')}${t('refuse')}</button></div>`)
}

function detail() {
  if (offer) return question()
  const one = current()
  if (!one) return `<article class="focus-item cleared" data-key="focus">${art('fern', '#d6b37a', 600, 650)}
    <h2>${t('nothing')}</h2><p>${query ? '' : t('nothing_hint')}</p></article>`
  const def = info(one)
  const kind = selected.side ? t(drops() ? 'floor' : 'storage') : t('group_' + def.group)
  return card(one, `${rare(one) ? rare(one) + ' &nbsp; · &nbsp; ' : ''}${kind} &nbsp; · &nbsp; ${kilos(unit(one))}`, [def.description, facts(one)].filter(Boolean).join(' '), actions(one))
}

function prepared() {
  if (!spells) return ''
  return `<div class="prepared" data-key="prepared">
    <div class="title-line"><h2>${t('spells')}</h2><button data-command="book">${k('B')}${t('edit')}</button></div>
    ${spells.length ? `<div class="formulae">${spells.slice(0, 4).map(one => `<button data-command="book" title="${esc(one.label)}">
      <i>${arc()}${art('sig' + one.id, '#ffefd0')}</i>${k(one.key)}<span>${esc(one.label)}</span></button>`).join('')}</div>`
      : `<p>${t('spells_none')}</p>`}
  </div>`
}

function render() {
  if (!shown) return
  const [mine, right] = bags, next = document.createElement('div')
  const name = right.title || t('floor')
  const groups = setup.groups.filter(one => one === 'all' || one === category || list(0).some(row => info(row).group === one))
  next.innerHTML = `<header>
      <span class="signature">Daddy Wizard</span>
      <nav><button class="active" data-filter="all">${t('inventory')}</button>
      ${spells ? `<button data-command="book">${t('spellbook')}</button>` : ''}</nav>
      <button class="classic" data-command="sort">${k('R')}${t('sort')}</button>
    </header>
    <article class="store bag" data-key="bag" data-side="0">
      <div class="title-line"><h1>${t('bag')}</h1>
        <div class="mass">${fmt(mine.weight / 1000)} / ${kilos(mine.maxWeight)}<div><i style="width:${Math.min(100, mine.weight * 100 / mine.maxWeight)}%">${smudge()}</i></div></div>
      </div>
      <div class="cats" data-key="cats">${groups.map(one => `<button data-filter="${one}" class="${category === one ? 'active' : ''}">${t('group_' + one)}${category === one ? smudge() : ''}</button>`).join('')}</div>
      ${grid(0)}<div class="counter" data-key="counter"><span>${t('used')} &nbsp; ${list(0).length} / ${mine.slots}</span>
        <input id="search" maxlength="32" placeholder="${t('search')}" aria-label="${t('search')}">${pages(0)}</div>
    </article>
    ${detail()}
    <article class="store floor" data-key="floor" data-side="1">
      <div class="title-line"><h1 class="${name.length > 13 ? 'long' : ''}" title="${esc(name)}">${esc(name)}</h1>
        <span>${fmt(right.weight / 1000)} / ${kilos(right.maxWeight)}</span></div>
      <div class="ground-line" data-key="ground-line"><span>${t('used')} &nbsp; ${list(1).length} / ${right.slots}</span>${pages(1)}</div>
      ${grid(1)}
    </article>
    ${prepared()}
    <footer><div class="hints"><span>${k('1–5')}${t('hint_belt')}</span><span>${k('K')}${t(drops() ? 'floor' : 'storage')}</span>
      <span>${k('Shift')}${t('hint_all')}</span><span>${k('Ctrl')}${t('hint_half')}</span><span>${k('Alt')}${t('use')}</span></div><button data-command="close">${k('Esc')}${t('close')}</button></footer>`
  morph(view, next)
  ink()
  const field = $('quantity'), now = current(), face = now ? `${selected.side}:${selected.slot}:${now.name}` : ''
  if (field && Number(field.value) !== count && !(document.activeElement === field && !field.value)) field.value = count
  if (face !== pictured && !offer) enter(view.querySelector('.exhibit .prop'), 0, 10)
  pictured = face
  if (drag && drag.ghost) hover()
}

document.addEventListener('error', event => {
  if (event.target.tagName !== 'IMG') return
  broken.add(event.target.getAttribute('src'))
  const blank = document.createElement('i')
  blank.className = 'prop fallback'
  blank.textContent = event.target.alt.slice(0, 2)
  event.target.replaceWith(blank)
}, true)

// After every change: keep the choice and the drag sensible, draw, and let the slots that changed swell.
function settle(before) {
  const now = current()
  if (!now || selected.name && now.name !== selected.name) {
    const near = page(selected.side).filter(slot => item(selected.side, slot))
    const chosen = people
    select(selected.side, near.find(slot => slot >= selected.slot) || near[near.length - 1])
    if (chosen && current()) people = null
  } else count = Math.min(count, now.count)
  selected.name = current() && current().name
  if (drag) {
    const one = item(drag.side, drag.slot)
    if (same(one, drag.one)) drag.one = one
    else release()
  }
  if (menu && !same(item(menu.side, menu.slot), menu.one)) closeMenu()
  render()
  if (!before) return
  bags.forEach((bag, side) => {
    const old = before[side]
    if (!old || old.id !== bag.id) return
    for (const slot in bag.items) {
      const was = old.items[slot], one = bag.items[slot]
      if (!was || was.name !== one.name || was.count < one.count) swell(pictureAt(side, slot))
    }
  })
}

// Intents

function refuse(code, node, from, one, home) {
  shake(node)
  if (from && home) fly(one, from, home)
  post('fail', { code })
}

// `from` is where the hand let go. Without it the item leaves from its own slot.
function move(side, slot, toSide, toSlot, amount, from) {
  const one = item(side, slot)
  if (!one || side === toSide && slot === toSlot) return
  if (toSlot > bags[toSide].slots) return
  const whole = Math.min(amount, one.count), why = refusal(side, slot, toSide, toSlot, whole)
  const home = pictureAt(side, slot), target = toSlot && pocketAt(toSide, toSlot)
  if (why) return refuse(why, target || home, from, one, home)
  if (bags[toSide].ground) return drop(slot, whole, from)
  const there = toSlot && item(toSide, toSlot), swap = there && !stacks(there, one)
  const start = from || home && spot(home), end = swap && target && spot(target)
  if (side === toSide && toSlot && whole === one.count && selected.side === side && selected.slot === slot) selected.slot = toSlot
  if (!push('move', { from: bags[side].id, fromSlot: slot, to: bags[toSide].id, toSlot, count: whole })) return
  const worn = place => side === 0 && toSide === 0 && Boolean(setup.fitted[place])
  const cue = worn(toSlot) ? 'equip' : worn(slot) ? 'unequip' : whole < one.count && !there ? 'split' : undefined
  play(one, side && !toSide && !from ? 'pick' : 'put', there && !swap ? 1.12 : 1, cue)
  arrive(one, start, toSide, queue[queue.length - 1].place)
  if (swap && end) fly(there, end, pictureAt(side, slot))
}

// The page stays where it is. An item for another page flies to the arrow that leads there.
function arrive(one, start, side, slot) {
  if (!start || !Number.isInteger(slot)) return
  const shown = page(side), way = slot < shown[0] ? '-1' : '1', column = `[data-side="${side}"]`
  fly(one, start, pictureAt(side, slot) || view.querySelector(`${column} [data-turn="${way}"]`) || view.querySelector(`${column} .title-line`))
}

function drop(slot, amount, from) {
  const one = item(0, slot), home = pictureAt(0, slot), start = from || home && spot(home)
  if (tied(one)) return refuse('bound', home, from, one, home)
  if (!push('drop', { slot, count: amount })) return
  play(one, 'put', 0.92, 'drop')
  arrive(one, start, 1, queue[queue.length - 1].place)
}

// Slot 0 lets the server choose the place.
const transfer = (side, slot, amount, from) => move(side, slot, 1 - side, 0, amount, from)

function dress(slot) {
  const kind = info(item(0, slot)).fit
  const fits = Object.keys(setup.fitted).map(Number).filter(one => setup.fitted[one] === kind)
  const target = fits.find(one => stacks(item(0, one), item(0, slot))) || fits.find(one => !item(0, one)) || fits[0]
  if (target) move(0, slot, 0, target, item(0, slot).count)
}

const vacant = () => {
  for (let free = 6; free <= setup.pack; free++) if (!item(0, free)) return free
}

// A full pack still has the belt, and an equal stack takes the rest.
function undress(slot) {
  const one = item(0, slot), alike = Object.values(bags[0].items).find(row => row.slot > 5 && !setup.fitted[row.slot] && row.slot !== slot
    && stacks(row, one) && row.count + one.count <= (info(one).max || Infinity))
  const free = alike ? alike.slot : vacant() || setup.fitted[slot] && [1, 2, 3, 4, 5].find(place => !item(0, place))
  if (free) move(0, slot, 0, free, item(0, slot).count)
  else refuse('full', pocketAt(0, slot))
}

function split(slot) {
  if (item(0, slot).count < 2) return
  const free = vacant() || [1, 2, 3, 4, 5].find(place => !item(0, place))
  if (free) move(0, slot, 0, free, Math.floor(item(0, slot).count / 2))
  else refuse('full', pocketAt(0, slot))
}

// Shift and a click: into the open chest, otherwise to its own slot or the belt and back.
function quick(side, slot) {
  const one = item(side, slot)
  if (side || other()) return transfer(side, slot, one.count)
  if (setup.fitted[slot] || slot < 6) return undress(slot)
  if (info(one).fit) return dress(slot)
  const free = [1, 2, 3, 4, 5].find(place => !item(0, place))
  if (free) move(0, slot, 0, free, one.count)
  else refuse('full', pocketAt(0, slot))
}

function amount(value) {
  const one = offer && selected.side ? null : current()
  const most = one ? one.count : 1
  count = Math.min(most, Math.max(1, Math.trunc(value || 1)))
  render()
}

function answer(data) {
  const id = offer.id
  offer = null
  post('answer', { id, ...data })
  render()
}

const primaries = {
  take: one => transfer(1, one.slot, count),
  use: one => push('use', { slot: one.slot }),
  identify: one => push('use', { slot: one.slot }),
  unwrap: one => push('use', { slot: one.slot }),
  container: one => post('open', { id: one.container }),
  close: () => post('open'),
  wear: one => dress(one.slot),
  unwear: one => undress(one.slot),
  offer: one => { if (one && !selected.side && !tied(one)) answer({ slot: one.slot, count }) },
  accept: () => answer({ yes: true }),
}

async function choose() {
  const near = await post('near')
  if (!shown || !current()) return
  if (!near.list || !near.list.length) return refuse('nobody', view.querySelector('.commands'))
  people = near.list
  faces = 0
  aimed = -1
  swapping = false
  render()
}

function hand(person) {
  if (!person) return
  const data = { slot: selected.slot, target: person.id, count }
  if (swapping) Object.assign(data, { wantedSlot: 1, wantedCount: 1 })
  people = null
  const one = current()
  if (push('give', data)) swapping ? notify(t('trade_wait')) : play(one, 'put', 1, 'gift')
  render()
}

function crowd(step) {
  const next = faces + 4 * step
  if (next >= 0 && next < people.length) { faces = next; aimed = -1 }
  render()
}

// Arrows walk through the shown students, so a gamepad can choose one as well.
function aim(step) {
  const shown = Math.min(4, people.length - faces)
  aimed = aimed < 0 ? step > 0 ? 0 : shown - 1 : (aimed + step + shown) % shown
  render()
}

function leave() {
  if (menu) return closeMenu()
  if (people) { people = null; return render() }
  if (offer) return answer({})
  post('close')
}

const commands = {
  close: leave,
  sort: () => push('sort', { id: bags[selected.side].id || bags[0].id }),
  book: () => { if (spells) post('book') },
  floor: () => { select(1 - selected.side, first(1 - selected.side)); settle() },
  trade: () => { if (people) { swapping = !swapping; render() } },
  primary() {
    const one = current(), name = offer ? primary() : one && primary(one)
    if (people) return aimed >= 0 && hand(people[faces + aimed])
    if (name) primaries[name](one)
  },
  give() { if (!offer && !people && !selected.side && current() && !tied(current())) choose() },
  transfer() { if (!offer && !people && !selected.side && current()) transfer(0, selected.slot, count) },
  drop() { if (!selected.side && current()) drop(selected.slot, count) },
  split() { split(selected.slot) },
  wrap() { push('wrap', { slot: selected.slot, count }) },
  write() { post('write', { slot: selected.slot }) },
  serial() {
    const field = document.createElement('textarea')
    field.value = current().serial
    document.body.append(field)
    field.select()
    document.execCommand('copy')
    field.remove()
    notify(t('copied'))
  },
}

// The menu of the right button works on the whole stack.

const giftable = one => list(0).some(row => row.name === setup.paper) && one.name !== setup.paper
  && !info(one).keep && !info(one).mystery && !one.container && !one.bound

function openMenu(side, slot, x, y) {
  const one = item(side, slot)
  hideTip()
  select(side, slot)
  settle()
  const whole = one.count > 1 ? ` <span>×${fmt(one.count)}</span>` : '', lines = []
  const line = (command, letter, text, extra = '') => lines.push(`<button data-command="${command}">${letter ? k(letter) : '<i></i>'}${t(text)}${extra}</button>`)
  if (primary(one)) line('primary', 'F', primary(one), side ? whole : '')
  if (!side && !tied(one)) line('give', 'G', 'give', whole)
  if (!side && !info(one).keep && other() && !drops()) line('transfer', 'X', 'store', whole)
  if (!side && !tied(one)) line('drop', drops() ? 'X' : '', 'drop', whole)
  if (!side && one.count > 1) line('split', '', 'split')
  if (!side && giftable(one)) line('wrap', '', 'wrap', whole)
  if (!side && info(one).single && !info(one).mystery) line('write', '', 'sign')
  if (one.serial && setup.showSerial) line('serial', '', 'copy')
  if (!lines.length) return
  closeMenu()
  const box = document.createElement('div'), [left, top] = place(x, y)
  box.className = 'choices'
  box.innerHTML = lines.join('')
  over.append(box)
  box.style.left = Math.min(left, 1900 - box.offsetWidth) + 'px'
  box.style.top = Math.min(top, 1060 - box.offsetHeight) + 'px'
  menu = { side, slot, one, box }
  enter(box, 0, -8, 120)
}

function closeMenu() {
  if (menu) menu.box.remove()
  menu = null
}

// The card beside a slot under the mouse.

let tip, waiting

function hideTip() {
  clearTimeout(waiting)
  if (tip) tip.remove()
  tip = null
}

function showTip(pocket) {
  const side = sideOf(pocket), one = item(side, Number(pocket.dataset.slot))
  hideTip()
  if (!one || drag || menu || !shown) return
  const def = info(one), at = spot(pocket)
  tip = document.createElement('div')
  tip.className = 'tip'
  tip.innerHTML = `<b>${esc(called(one))}</b><small>${rare(one) ? rare(one) + ' · ' : ''}${t('group_' + def.group)} · ${kilos(mass(one))} · ×${fmt(one.count)}</small>
    ${def.description ? `<p>${esc(def.description)}</p>` : ''}${facts(one) ? `<p class="dim">${esc(facts(one))}</p>` : ''}
    ${demands(one) ? `<p class="dim">${demands(one)}</p>` : ''}
    ${one.serial && setup.showSerial ? `<p class="dim">${t('fact_serial')} ${esc(one.serial)}</p>` : ''}`
  over.append(tip)
  const right = at.x + at.size / 2 + 14
  tip.style.left = (right + tip.offsetWidth > 1900 ? at.x - at.size / 2 - 14 - tip.offsetWidth : right) + 'px'
  tip.style.top = Math.max(20, Math.min(at.y - 50, 1060 - tip.offsetHeight)) + 'px'
  enter(tip, right + tip.offsetWidth > 1900 ? 8 : -8, 0, 120)
}

// Mouse

const sideOf = node => Number(node.closest('[data-side]').dataset.side)
const pocketOf = node => node && node.closest && node.closest('.pocket')

function clicked(event) {
  const button = event.target.closest('button')
  if (!button || button.disabled) return
  const data = button.dataset
  if (menu && data.command) {
    const all = menu.one.count
    closeMenu()
    count = all
  }
  if (data.command) return commands[data.command]()
  if (data.person) return hand(people[faces + Number(data.person)])
  if (data.amount) return amount(+data.amount ? count + Number(data.amount) : Infinity)
  if (data.turn) return turn(sideOf(button), Number(data.turn))
  if (data.filter) { category = data.filter; offsets[0] = 0; select(0, first(0)); return settle() }
  const side = sideOf(button), slot = Number(data.slot), one = item(side, slot)
  if (!one) return
  if (!offer && !people) {
    if (event.shiftKey) return quick(side, slot)
    if (event.ctrlKey) return side || !drops() ? transfer(side, slot, Math.ceil(one.count / 2)) : split(slot)
    if (event.altKey || event.detail === 2 && slot === selected.slot && side === selected.side) {
      if (event.altKey) select(side, slot)
      return commands.primary()
    }
  }
  select(side, slot)
  settle()
}
view.addEventListener('click', clicked)
over.addEventListener('click', clicked)
shell.addEventListener('contextmenu', event => {
  event.preventDefault()
  const pocket = pocketOf(event.target)
  closeMenu()
  if (pocket && !people && !offer && !drag && item(sideOf(pocket), Number(pocket.dataset.slot))) {
    openMenu(sideOf(pocket), Number(pocket.dataset.slot), event.clientX, event.clientY)
  }
})
view.addEventListener('input', event => {
  if (event.target.id === 'search') {
    query = lower(event.target.value.trim())
    offsets = [0, 0]
    const side = first(selected.side) || !first(1 - selected.side) ? selected.side : 1 - selected.side
    select(side, first(side))
    return settle()
  }
  const raw = event.target.value.replace(/\D/g, '')
  if (!raw) event.target.value = ''
  amount(Number(raw))
})
view.addEventListener('focusin', event => {
  if (event.target.tagName !== 'INPUT') return
  event.target.select()
  post('typing', { on: true })
})
view.addEventListener('focusout', event => {
  if (event.target.tagName !== 'INPUT') return
  post('typing', { on: false })
  if (event.target.id === 'quantity') event.target.value = count
})
view.addEventListener('wheel', event => {
  const column = event.target.closest('[data-side]')
  if (!event.deltaY) return
  hideTip()
  closeMenu()
  if (people) return event.target.closest('.people') && crowd(Math.sign(event.deltaY))
  if (column) turn(Number(column.dataset.side), Math.sign(event.deltaY))
  else if (event.target.closest('.portion')) amount(count - Math.sign(event.deltaY))
})
view.addEventListener('mouseover', event => {
  const pocket = pocketOf(event.target)
  if (pocket && pocket.contains(event.relatedTarget)) return
  hideTip()
  if (pocket && !drag) waiting = setTimeout(showTip, 380, pocket)
})
view.addEventListener('mouseleave', hideTip)

// A button never keeps the focus, so space and enter cannot press it again while the student walks.
shell.addEventListener('mousedown', event => {
  if (event.target.tagName === 'INPUT') return
  event.preventDefault()
  if (document.activeElement && document.activeElement.tagName === 'INPUT') document.activeElement.blur()
  if (menu && !event.target.closest('.choices')) closeMenu()
})

// Dragging. The pointer only leaves its place, one frame draws it.

function release() {
  const old = drag
  if (!old) return
  drag = null
  clearTimeout(old.turning)
  if (old.ghost) old.ghost.remove()
  for (const node of view.querySelectorAll('.moving, .landing, .refused')) node.classList.remove('moving', 'landing', 'refused')
  return old
}

// Shift carries the stack, Ctrl half of it, otherwise the chosen amount. Inside one bag the whole stack goes.
function carried(toSide) {
  const one = drag.one
  if (drag.shift) return one.count
  if (drag.ctrl) return Math.ceil(one.count / 2)
  if (toSide === drag.side) return one.count
  return drag.side === selected.side && drag.slot === selected.slot ? count : 1
}

function hover() {
  const under = document.elementFromPoint(drag.x, drag.y), found = under && under.closest('.pocket, [data-turn], [data-command]')
  const node = found && (found.dataset.command === undefined || ['primary', 'give', 'transfer'].includes(found.dataset.command)) ? found : null
  const column = under && under.closest('[data-side]'), side = column ? Number(column.dataset.side) : undefined
  const pocket = pocketOf(node), slot = pocket && Number(pocket.dataset.slot)
  const own = pocket && side === drag.side && slot === drag.slot, chosen = carried(side)
  const bad = pocket && !own && refusal(drag.side, drag.slot, side, slot, chosen)
  for (const old of view.querySelectorAll('.landing, .refused')) if (old !== node) old.classList.remove('landing', 'refused')
  if (node && !own) {
    node.classList.toggle('landing', !bad)
    node.classList.toggle('refused', Boolean(bad))
  }
  drag.ghost.classList.toggle('bad', Boolean(bad))
  const text = `${called(drag.one)} × ${fmt(chosen)}`
  if (drag.text !== text) drag.ghost.querySelector('span').textContent = drag.text = text
  // Resting on an arrow turns the page.
  const arrow = node && node.dataset.turn && !node.disabled ? node : null
  if (arrow === drag.arrow) return
  clearTimeout(drag.turning)
  drag.arrow = arrow
  if (arrow) drag.turning = setTimeout(() => {
    if (!drag) return
    drag.arrow = null
    turn(sideOf(arrow), Number(arrow.dataset.turn))
  }, 420)
}

function follow() {
  if (!drag) return
  drag.frame = false
  if (!drag.ghost) {
    drag.ghost = document.createElement('div')
    drag.ghost.className = 'carried'
    drag.ghost.innerHTML = image(drag.one) + '<span></span>'
    over.append(drag.ghost)
    play(drag.one, 'pick', drag.ctrl ? 1.15 : 1)
    const pocket = pocketAt(drag.side, drag.slot)
    if (pocket) pocket.classList.add('moving')
  }
  const [x, y] = place(drag.x, drag.y)
  drag.ghost.style.transform = `translate3d(${x}px,${y}px,0)`
  hover()
}

view.addEventListener('pointerdown', event => {
  const pocket = pocketOf(event.target)
  hideTip()
  if (event.button || people || offer || trading() || !pocket) return
  const side = sideOf(pocket), slot = Number(pocket.dataset.slot), one = item(side, slot)
  if (one) drag = { side, slot, one, id: event.pointerId, x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, shift: event.shiftKey, ctrl: event.ctrlKey }
})
addEventListener('pointermove', event => {
  if (!drag || event.pointerId !== drag.id) return
  Object.assign(drag, { x: event.clientX, y: event.clientY, shift: event.shiftKey, ctrl: event.ctrlKey })
  if (drag.frame || !drag.ghost && Math.hypot(drag.x - drag.startX, drag.y - drag.startY) < 5) return
  drag.frame = true
  requestAnimationFrame(follow)
})
addEventListener('pointerup', event => {
  if (!drag || event.pointerId !== drag.id) return
  Object.assign(drag, { x: event.clientX, y: event.clientY })
  if (!drag.ghost) return release()
  const under = document.elementFromPoint(event.clientX, event.clientY)
  const column = under && under.closest('[data-side]'), pocket = pocketOf(under), side = column && Number(column.dataset.side)
  const chosen = carried(side), old = release(), [x, y] = place(event.clientX, event.clientY), from = { x, y, size: 96 }
  const home = pictureAt(old.side, old.slot), back = () => fly(old.one, from, home)
  if (column) {
    const slot = pocket && Number(pocket.dataset.slot)
    if (pocket && !(side === old.side && slot === old.slot)) return move(old.side, old.slot, side, slot, chosen, from)
    if (!pocket && side !== old.side) return transfer(old.side, old.slot, chosen, from)
    return back()
  }
  const target = under && under.closest('[data-command]')
  if (!target || !['primary', 'give', 'transfer'].includes(target.dataset.command)) return back()
  select(old.side, old.slot)
  count = chosen
  settle()
  back()
  commands[target.dataset.command]()
})
addEventListener('pointercancel', release)
addEventListener('blur', () => { release(); hideTip(); closeMenu() })

// Keyboard, the gamepad sends the same keys

const letters = { Escape: 'close', Tab: 'close', KeyK: 'floor', KeyF: 'primary', KeyX: 'transfer', KeyG: 'give', KeyB: 'book', KeyR: 'sort', KeyT: 'trade' }
const steps = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: -5, ArrowDown: 5 }

// The key of the bag as the browser names it.
const codeOf = label => /^[A-Z]$/.test(label) ? 'Key' + label : /^\d$/.test(label) ? 'Digit' + label : label === 'TAB' ? 'Tab' : label

// The number pad fills the potion belt with a potion, everything else goes to the belt.
function beltSlot(code, one) {
  const [, pad, digit] = /^(Digit|Numpad)([1-5])$/.exec(code)
  const potion = pad === 'Numpad' && info(one).fit === 'potion'
  return potion ? setup.quick[4 + Number(digit)] : Number(digit)
}

function press(code) {
  hideTip()
  if (drag) return code === 'Escape' && cancel()
  if (code === key) return post('close')
  if (menu && code !== 'Escape') closeMenu()
  if (letters[code]) return commands[letters[code]]()
  const digit = /^(?:Digit|Numpad)([1-5])$/.exec(code), one = current()
  if (digit && people) return Number(digit[1]) < 5 && hand(people[faces + Number(digit[1]) - 1])
  if (digit) {
    const slot = one && !selected.side && !offer && beltSlot(code, one)
    return slot && move(0, selected.slot, 0, slot, one.count)
  }
  if (code === 'PageUp' || code === 'PageDown') return people ? crowd(code === 'PageUp' ? -1 : 1) : turn(selected.side, code === 'PageUp' ? -1 : 1)
  if (steps[code] && people) return aim(Math.sign(steps[code]))
  if (!steps[code]) return
  const slots = page(selected.side).filter(slot => item(selected.side, slot))
  if (!slots.length) return
  const step = slots.length <= 5 ? Math.sign(steps[code]) : steps[code]
  select(selected.side, slots[(slots.indexOf(selected.slot) + step + slots.length) % slots.length])
  settle()
}

function cancel() {
  const [x, y] = place(drag.x, drag.y), old = release()
  if (old.ghost) fly(old.one, { x, y, size: 96 }, pictureAt(old.side, old.slot))
}

// The number in the hand follows Shift and Ctrl without a move of the mouse.
function modifier(event) {
  if (!drag || !drag.ghost || !['Shift', 'Control'].includes(event.key)) return
  Object.assign(drag, { shift: event.shiftKey, ctrl: event.ctrlKey })
  hover()
}
addEventListener('keyup', modifier)
addEventListener('keydown', event => {
  if (!shown) return
  modifier(event)
  if (event.key === 'Alt') return event.preventDefault()
  if (event.ctrlKey && event.code === 'KeyF') { event.preventDefault(); return $('search').focus() }
  if (event.ctrlKey || event.altKey || event.metaKey) return
  if (event.target.tagName === 'INPUT') {
    if (!['Tab', 'Escape', 'Enter'].includes(event.code)) return
    event.preventDefault()
    if (event.code === 'Escape' && event.target.id === 'search' && event.target.value) {
      event.target.value = ''
      event.target.dispatchEvent(new Event('input', { bubbles: true }))
    }
    return event.target.blur()
  }
  if (event.repeat && !steps[event.code]) return
  if (['Tab', 'Space', 'Enter'].includes(event.code) || steps[event.code]) event.preventDefault()
  press(event.code)
}, true)

const pad = { 0: 'KeyF', 1: 'Escape', 2: 'KeyX', 3: 'KeyG', 4: 'PageUp', 5: 'PageDown', 8: 'KeyK', 9: 'KeyR', 12: 'ArrowUp', 13: 'ArrowDown', 14: 'ArrowLeft', 15: 'ArrowRight' }
let polling = false, pressed = {}

function poll(now) {
  const found = Array.from(navigator.getGamepads()).find(Boolean)
  if (!shown || !found) { polling = false; return }
  for (const index in pad) {
    const down = found.buttons[index] && found.buttons[index].pressed
    // A held arrow repeats.
    if (down && (!pressed[index] || steps[pad[index]] && now > pressed[index])) {
      press(pad[index])
      pressed[index] = now + (pressed[index] ? 110 : 360)
    }
    if (!down) pressed[index] = 0
  }
  requestAnimationFrame(poll)
}
function listen() {
  if (polling || !shown || !Array.from(navigator.getGamepads()).find(Boolean)) return
  polling = true
  requestAnimationFrame(poll)
}
addEventListener('gamepadconnected', listen)

// Messages

function fit() {
  const zoom = scale()
  stage.style.zoom = over.style.zoom = zoom
  over.style.left = (innerWidth / zoom - 1920) / 2 + 'px'
  over.style.top = (innerHeight / zoom - 1080) / 2 + 'px'
}
addEventListener('resize', fit)

const on = {
  setup(data) {
    setup = data
    document.documentElement.lang = data.language
    ddwzGilding()
    loudness()
    fit()
    render()
  },
  open(data) {
    const known = shown && truth[0] && truth[0].id === data.mine.id, right = truth[1] && truth[1].id
    key = codeOf(data.key)
    setup.keys = data.keys
    spells = data.spells || null
    truth = [read(data.mine), data.other ? read(data.other) : ground()]
    foresee()
    if (!known) {
      queue = []
      held = []
      foresee()
      offsets = [0, 0]
      category = 'all'
      query = ''
      const side = first(0) || !first(1) ? 0 : 1
      select(side, first(side))
      shell.hidden = false
      shell.classList.remove('away')
      shown = true
    } else if (right !== bags[1].id) {
      offsets[1] = 0
      if (selected.side) select(1, first(1))
    }
    if (data.select) select(0, data.select)
    selected.name = undefined
    settle()
    if (!known) { appear(); warmSounds([...list(0), ...list(1)]) }
    else if (right !== bags[1].id && !(right === '' && drops())) enter(view.querySelector('.floor'), 22, 0, 180)
    listen()
  },
  diff: changed,
  done: finish,
  limits(data) { limits = data.list || {}; render() },
  loudness(data) { board.own = data.own / 100; loudness() },
  sound(data) { play(data, data.act) },
  sign(data) { if (shown) push('sign', data) },
  gained(data) {
    if (data.count > 0) play(data, 'pick', 1, ['epic', 'legendary', 'unique'].includes(info(data).rarity) ? 'rare' : undefined)
    const box = document.createElement('div'), name = t(data.count > 0 ? 'note_added' : 'note_removed')
    box.innerHTML = `<p>${esc(name)} ${Math.abs(data.count)}x</p>${image(data)}<p>${esc(info(data).label)}</p>`
    $('gained').prepend(box)
    setTimeout(() => box.classList.add('gone'), 2500)
    setTimeout(() => box.remove(), 2700)
  },
  spells(data) { if (spells) { spells = data.list; render() } },
  veil(data) {
    people = null
    release()
    hideTip()
    closeMenu()
    shell.classList.toggle('away', data.on)
    render()
  },
  ask(data) {
    offer = data
    people = null
    count = 1
    release()
    closeMenu()
    render()
    const clock = view.querySelector('.clock')
    if (clock) clock.animate([{ transform: 'none' }, { transform: 'scaleX(0)' }], { duration: data.ms, fill: 'forwards' })
  },
  endAsk() { offer = null; render() },
  close() {
    if (!shown) return
    release()
    hideTip()
    closeMenu()
    shown = false
    queue = []
    held = []
    people = offer = null
    $('notice').textContent = ''
    vanish(() => {
      shell.hidden = true
      view.replaceChildren()
      over.replaceChildren()
      pictured = ''
    })
  },
}
addEventListener('message', event => {
  const { action, data } = event.data || {}
  if (on[action]) on[action](data || {})
})
post('ready')
