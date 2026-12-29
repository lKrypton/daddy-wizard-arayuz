// Two copies of the bags. `truth` is what the server confirmed, `bags` is truth plus the intents still on their way.
// An intent shows at once, and a refusal takes it back. The server alone decides.
let setup = { text: {}, items: {}, fitted: {}, groups: [], pack: 50 }
let truth = [], bags = [], queue = [], held = []
let limits = {} // Items this student cannot use: name to the conditions that are missing.

const info = one => setup.items[one.name] || { label: one.name, group: 'other', weight: 0 }
// An opened meal weighs what is left of it.
const called = one => one.title || info(one).label // A key may carry the name of its house.
const unit = one => one.left < one.whole ? Math.ceil(info(one).weight * one.left / one.whole) : info(one).weight
const mass = (one, count = one.count) => unit(one) * count + (one.contents || 0)
const item = (side, slot) => bags[side] && bags[side].items[slot]
const list = side => Object.values(bags[side].items)
const ground = () => ({ id: '', title: '', slots: setup.floor.slots, weight: 0, maxWeight: setup.floor.weight, items: {}, ground: true })
const read = bag => ({ ...bag, items: Object.fromEntries(bag.rows.map(row => [row.slot, row])) })

const traits = ['name', 'quality', 'durability', 'serial', 'contents', 'container', 'sign', 'title', 'bound', 'left']
const same = (a, b) => Boolean(a && b) && traits.every(key => a[key] === b[key])
const stacks = (a, b) => same(a, b) && !info(a).single && !a.left // Every opened meal lies alone.
const token = one => `${one.name}|${one.serial || ''}` // Names the thing an intent was meant for.
const kindOf = (bag, slot) => bag === bags[0] ? setup.fitted[slot] : undefined

// How much of the weight in `inner` already counts in the bag that carries it.
function share(outer, inner) {
  const carrier = inner.id.startsWith('item:') && Object.values(outer.items).find(row => row.container === inner.id)
  return carrier ? (100 - (info(carrier).light || 0)) / 100 : 0
}

// The same rules as the server, in the same order. Only used to draw early.

function lift(bag, slot, count) {
  const one = bag.items[slot]
  bag.weight -= mass(one, count)
  if (one.count === count) delete bag.items[slot]
  else bag.items[slot] = { ...one, count: one.count - count }
  return { ...one, count }
}

function lay(bag, slot, one) {
  const there = bag.items[slot]
  bag.weight += mass(one)
  bag.items[slot] = { ...one, slot, count: one.count + (there ? there.count : 0) }
}

// The place the server will choose: the own slot, an equal stack, then the first free slot.
function room(side, one) {
  const bag = bags[side], def = info(one)
  if (!side && def.keep && def.fit) {
    const own = Object.keys(setup.fitted).map(Number).find(slot => setup.fitted[slot] === def.fit && !bag.items[slot])
    if (own) return own
  }
  for (let slot = 1; slot <= bag.slots; slot++) {
    const there = bag.items[slot]
    if (stacks(there, one) && there.count + one.count <= (def.max || Infinity)) return slot
  }
  for (let slot = 1; slot <= bag.slots; slot++) if (!bag.items[slot] && !kindOf(bag, slot)) return slot
}

const guesses = {
  move(data) {
    const from = bags.find(bag => bag.id === data.from), to = bags.find(bag => bag.id === data.to)
    const one = from && to && from.items[data.fromSlot]
    if (!one || one.count < data.count) return
    const slot = data.toSlot || room(bags.indexOf(to), { ...one, count: data.count })
    if (!slot) return
    const there = to.items[slot], swap = there && !stacks(there, one)
    if (swap && data.count !== one.count) return
    const moved = mass(one, data.count) - (swap ? mass(there) : 0)
    to.weight -= Math.ceil(moved * share(to, from))
    from.weight += Math.ceil(moved * share(from, to))
    if (swap) {
      const back = lift(to, slot, there.count)
      lay(to, slot, lift(from, data.fromSlot, data.count))
      lay(from, data.fromSlot, back)
    } else lay(to, slot, lift(from, data.fromSlot, data.count))
    return slot
  },
  drop(data) {
    const one = item(0, data.slot)
    if (!one || one.count < data.count) return
    const gone = lift(bags[0], data.slot, data.count)
    const slot = bags[1].ground && room(1, gone)
    if (slot) lay(bags[1], slot, gone)
    return slot || true
  },
  give(data) {
    const one = item(0, data.slot)
    if (data.wantedSlot || !one || one.count < data.count) return
    lift(bags[0], data.slot, data.count)
    return true
  },
}

function foresee() {
  bags = truth.map(bag => ({ ...bag, items: { ...bag.items } }))
  for (const one of queue) {
    one.place = guesses[one.name] && guesses[one.name](one.data) // The slot it lands in.
    one.guessed = Boolean(one.place)
  }
}

const codes = { permission: 'denied', spells: 'level', alchemy: 'level' }

// Why a stack cannot go there, or nothing. The server checks everything again.
function refusal(side, slot, toSide, toSlot, count) {
  const one = item(side, slot), from = bags[side], to = bags[toSide]
  const there = toSlot && to.items[toSlot], swap = there && !stacks(there, one)
  const wrong = (row, bag, place) => row && kindOf(bag, place) && info(row).fit !== kindOf(bag, place)
  if (!toSlot && side !== toSide && !room(toSide, { ...one, count })) return 'full'
  if (toSlot && wrong(one, to, toSlot) || swap && wrong(there, from, slot)) return 'unfit'
  const why = row => limits[row.name] && (codes[limits[row.name][0]] || limits[row.name][0])
  const worn = (bag, place) => kindOf(bag, place) && kindOf(bag, place) !== 'potion'
  if (toSlot && worn(to, toSlot) && why(one)) return why(one)
  if (swap && worn(from, slot) && why(there)) return why(there)
  if (swap && count !== one.count) return 'split'
  if (side === toSide) return
  const strange = (row, bag) => bag.only && bag.only.length && !bag.only.includes(info(row).kind)
  if (strange(one, to) || swap && strange(there, from)) return 'unfit'
  const locked = row => row && (info(row).keep || row.container && (row.container === bags[1].id || bags[1].id.startsWith('item:')))
  if (locked(one) || swap && locked(there)) return 'denied'
  const moved = mass(one, count) - (swap ? mass(there) : 0)
  const after = to.weight + moved - Math.ceil(moved * share(to, from))
  if (after > Math.max(to.maxWeight, to.weight)) return 'full'
}

// Sending

const pause = { move: 130, drop: 340, sort: 1050, use: 340, give: 500, wrap: 500, sign: 1000 } // The server counts requests per second.
let last = -2000

const places = data => JSON.stringify([[data.from, data.fromSlot], [data.to, data.toSlot]].map(([id, slot]) => {
  const bag = truth.find(one => one.id === id), row = bag && bag.items[slot]
  return row ? [row.count, ...traits.map(key => row[key])] : 0
}))

// What lies where an intent begins.
function source(list, data) {
  const bag = data.from === undefined ? list[0] : list.find(one => one.id === data.from)
  return bag && bag.items[data.fromSlot || data.slot]
}

const trading = () => Boolean(queue[0] && queue[0].data.wantedSlot)

function push(name, data) {
  if (trading()) { notify(t('trade_wait')); return false }
  if (queue.length > 11 || !guesses[name] && queue.some(one => one.name === name)) return false
  queue.push({ name, data, what: source(bags, data) })
  foresee()
  settle()
  send()
  return true
}

async function send() {
  const head = queue[0]
  if (!head || head.sent) return
  head.sent = true
  const wait = last + pause[head.name] - performance.now()
  if (wait > 0) await new Promise(done => setTimeout(done, wait))
  if (queue[0] !== head) return
  // An earlier intent may have put another thing into that slot.
  const now = source(truth, head.data)
  if (head.what && (!now || token(now) !== token(head.what))) return finish({ failed: true, why: 'stale' })
  last = performance.now()
  if (head.name === 'move') head.seen = places(head.data)
  const answer = await post(head.name, head.what ? { ...head.data, is: token(head.what) } : head.data).catch(() => null)
  if (queue[0] === head && (!answer || !answer.ok)) finish({ failed: true, why: answer && answer.why || 'unavailable' })
}

function absorb(data) {
  const bag = truth.find(one => one.id === data.id)
  if (!bag || data.rev <= bag.rev) return
  Object.assign(bag, { weight: data.weight, maxWeight: data.maxWeight, rev: data.rev, slots: data.slots })
  for (const row of data.rows) {
    if (row.name) bag.items[row.slot] = row
    else delete bag.items[row.slot]
  }
}

// Changes wait for the answer of an intent that is already drawn, otherwise it would show twice.
function changed(data) {
  if (queue[0] && queue[0].sent && queue[0].guessed) return held.push(data)
  const before = bags
  absorb(data)
  foresee()
  settle(before)
}

function finish(data) {
  const head = queue.shift(), before = bags
  if (head && !data.failed && head.name === 'drop' && truth[1].ground && Number.isInteger(head.place)) { // Until the pile opens.
    lay(truth[1], head.place, { ...truth[0].items[head.data.slot], count: head.data.count })
  }
  for (const one of held.splice(0)) absorb(one)
  if (data.failed && head) {
    // Someone else changed the chest first. The same slots still hold the same things, so ask once more.
    if (data.why === 'stale' && head.name === 'move' && !head.again && head.seen === places(head.data)) {
      queue.unshift({ ...head, sent: false, again: true })
    } else {
      if (queue.length) notify(t('undone', queue.length))
      queue = []
      if (data.why !== 'none' || head.name !== 'sort') post('fail', { code: /^[a-z]+$/.test(data.why || '') ? data.why : 'unavailable' })
    }
  }
  foresee()
  settle(before)
  send()
}
