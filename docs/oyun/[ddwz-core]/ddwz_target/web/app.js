// Turns the game's messages into a state, a few CSS variables and plain rows. The contract is in hedef-goz-BRIEF.md.
import { createState } from './state.js'

const $ = (id) => document.getElementById(id)
const root = $('target'), list = $('list'), rowsBox = $('rows')
let data = { rows: [], index: 0, title: null }, index = 0, from = 0
let options = { follow: false, scale: 1, rows: 6, words: {}, rightBack: true }
let look = { x: 0, y: 0, seen: false }

const set = (name, value) => root.style.setProperty(name, value)
// Short moments the design may answer: "target", "refuse", "act".
const signal = (name) => root.dispatchEvent(new CustomEvent(name))
const state = createState((next) => {
    root.dataset.state = next
    root.hidden = next === 'closed'
})

const clamp = (v, edge) => Math.max(-edge, Math.min(edge, v))

// Screen values run from -1 to 1. The eye may travel, but its whole list stays on the screen.
function place() {
    const gone = options.follow && data.rows.length > 0
    const room = Math.max(0, .94 - list.getBoundingClientRect().height / innerHeight)
    const x = gone ? clamp(look.x, .92) : 0, y = gone ? clamp(look.y, Math.min(.86, room)) : 0
    set('--eye-x', (x + 1) / 2)
    set('--eye-y', (y + 1) / 2)
    set('--target-x', (look.x + 1) / 2)
    set('--target-y', (look.y + 1) / 2)
    set('--gaze-x', look.seen ? clamp(look.x - x, 1) : 0)
    set('--gaze-y', look.seen ? clamp(look.y - y, 1) : 0)
    root.dataset.side = x > .3 ? 'left' : 'right'
}

const el = (className, text) => {
    const node = document.createElement('span')
    node.className = className
    node.textContent = text
    return node
}

function line(row, i) {
    const node = document.createElement('div')
    node.className = 'row'
    node.dataset.index = i
    node.classList.toggle('locked', !!row.locked)
    node.classList.toggle('hold', !!row.hold)
    node.classList.toggle('menu', !!row.menu)
    if (row.color) node.style.setProperty('--row-color', row.color)
    node.append(el('key', i < 9 ? i + 1 : ''), el('name', row.label))
    if (row.hold && !row.locked) node.append(el('after', options.words.hold))
    if (row.locked) node.append(el('why', row.locked))
    return node
}

const first = () => Math.max(0, Math.min(index - Math.floor(options.rows / 2), data.rows.length - options.rows))

function mark() {
    for (const node of rowsBox.children) node.classList.toggle('on', Number(node.dataset.index) === index)
    $('count').textContent = `${index + 1} / ${data.rows.length}`
}

function render() {
    from = first()
    list.hidden = data.rows.length === 0
    $('menu').hidden = !data.title
    $('back').textContent = options.words.back
    $('back').dataset.button = options.rightBack ? 'right' : 'backspace'
    $('title').textContent = data.title || ''
    $('count').hidden = data.rows.length <= options.rows
    rowsBox.replaceChildren(...data.rows.slice(from, from + options.rows).map((row, n) => line(row, from + n)))
    mark()
}

function release() {
    root.classList.remove('holding')
    state.hold(false)
}

const actions = {
    open(next) {
        options = next
        data = { rows: [], index: 0, title: null }
        index = 0
        look = { x: 0, y: 0, seen: false }
        root.classList.remove('holding')
        set('--scale', next.scale)
        render()
        place()
        state.open()
    },
    look(next) { look = next; place(); state.look(next.seen) },
    list(next) {
        data = next
        index = next.index
        root.classList.remove('holding')
        render()
        place()
        state.list(next.rows.map((row) => !!row.locked), index)
        if (next.rows.length) signal('target')
    },
    pick(next) {
        index = next.index
        if (first() !== from) render()
        else mark()
        state.pick(index)
    },
    press(next) { set('--hold-ms', `${next.ms}ms`); root.classList.add('holding'); state.hold(true) },
    release,
    refuse() { signal('refuse') },
    act() { root.classList.remove('holding'); state.act(); signal('act') },
    close() { root.classList.remove('holding'); state.close() }
}

addEventListener('message', ({ data: message }) => {
    if (message && Object.prototype.hasOwnProperty.call(actions, message.action)) actions[message.action](message.data || {})
})

// The game keeps its messages until the page reports itself.
if (typeof GetParentResourceName === 'function') {
    fetch(`https://${GetParentResourceName()}/ready`, { method: 'POST', body: '{}' })
}
