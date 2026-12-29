const $ = id => document.getElementById(id)
const focuses = ['body', 'head', 'chest', 'legs', 'feet']
let state, words, rows = new Map(), waiting = 0

async function ask(name, data = {}) {
    const owner = state
    const blocking = !['camera', 'photos', 'before', 'ready', 'opened'].includes(name)
    const saveButton = blocking && $('save')
    if (blocking) waiting++
    if (saveButton) saveButton.disabled = true
    try {
        const answer = await fetch(`https://${GetParentResourceName()}/${name}`, { method: 'POST', body: JSON.stringify(data) })
        const result = await answer.json()
        if (result.error) problem(result.ok === false ? words.failed : result.error)
        return result
    } catch {
        problem(words.failed)
        return {}
    } finally {
        if (blocking && state === owner) {
            waiting--
            if (saveButton) saveButton.disabled = waiting > 0
        }
    }
}

function el(tag, text, className) {
    const node = document.createElement(tag)
    if (text != null) node.textContent = text
    if (className) node.className = className
    return node
}

function button(text, run, className) {
    const node = el('button', text, className)
    node.type = 'button'
    node.addEventListener('click', run)
    return node
}

// Inline vector ornaments inherit the text colour of the control.
function illustrate(node, name) {
    const ns = 'http://www.w3.org/2000/svg'
    const icon = document.createElementNS(ns, 'svg')
    const use = document.createElementNS(ns, 'use')
    use.setAttribute('href', '#ink-' + name)
    icon.setAttribute('aria-hidden', 'true')
    icon.append(use)
    node.prepend(icon)
    return node
}

// Short moves of whole blocks. Only opacity and transform, so the game never waits for a layout.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches
function enter(node, x, y, ms = 180) {
    if (still) return
    node.animate([{ opacity: 0, transform: `translate(${x}rem, ${y}rem)` }, { opacity: 1, transform: 'none' }],
        { duration: ms, easing: 'cubic-bezier(.2, .8, .3, 1)', fill: 'backwards' })
}

// A list follows its goal over a few frames, at the same pace on every screen.
const glides = new Map()
function glide(node, key, goal) {
    goal = Math.max(0, goal)
    if (still) return void (node[key] = goal)
    const running = glides.has(node)
    glides.set(node, goal)
    if (running) return
    let last = performance.now()
    requestAnimationFrame(function step(now) {
        if (!glides.has(node)) return
        const goal = glides.get(node), left = goal - node[key], before = node[key]
        const move = left * (1 - Math.exp(-Math.min(50, now - last) / 55))
        last = now
        node[key] = Math.abs(left) < 1 ? goal : before + Math.sign(left) * Math.max(1, Math.abs(move))
        if (Math.abs(left) < 1 || node[key] === before) glides.delete(node)
        else requestAnimationFrame(step)
    })
}

function copyText(text) {
    const area = el('textarea', null, 'offscreen')
    area.value = text
    document.body.append(area)
    area.select()
    const done = document.execCommand('copy')
    area.remove()
    problem(done ? '' : words.copyFailed)
    return done
}

function problem(text) { $('problem').textContent = text || '' }

function coins(total) {
    const parts = [[Math.floor(total / 493), 'g'], [Math.floor(total % 493 / 29), 's'], [total % 29, 'k']]
    return parts.filter(part => part[0]).map(part => part[0] + part[1]).join(' ')
}

// A slider sends its latest value only, one request at a time.
function sender(id) {
    let next, busy = false
    return async change => {
        next = { ...next, ...change }
        if (busy) return
        busy = true
        while (next) {
            const data = { id, ...next }
            next = null
            const result = await ask('set', data)
            if (!next && result.row) refresh(result)
        }
        busy = false
    }
}

function refresh(result) {
    for (const row of [result.row, result.also]) if (row) rows.get(row.id)?.update(row)
    if ('back' in result) status(result)
}

function status(next) {
    Object.assign(state, { back: next.back, forward: next.forward, changed: next.changed, changes: next.changes, covers: next.covers || state.covers })
    $('reset').disabled = !state.changed
    price()
    covers()
    $('undo').disabled = !state.back
    $('redo').disabled = !state.forward
}

// The price belongs to a change, so it only speaks up together with one.
function price() {
    const parts = []
    if (state.changes) parts.push(state.changes === 1 ? words.change : words.changes.replace('%s', state.changes))
    if (state.price) parts.push(words.price.replace('%s', coins(state.price)))
    if (state.poor) parts.push(words.poor)
    $('price').textContent = parts.join(' · ')
    $('price').classList.toggle('poor', state.poor === true)
}

// A row of plain icons. The words of the one under the pointer stand at its end.
function iconRow(box, name, list) {
    const tip = el('span', null, 'tip')
    box.replaceChildren(...list.map(item => {
        const node = illustrate(button('', async () => { await item.run(); if (tip.textContent) show() }), item.icon)
        node.dataset.name = item.name
        node.setAttribute('aria-label', item.label())
        const show = () => { tip.textContent = item.label(); if (item.key) tip.append(el('kbd', item.key)) }
        for (const type of ['pointerenter', 'focus', 'click']) node.addEventListener(type, show)
        for (const type of ['pointerleave', 'blur']) node.addEventListener(type, () => { tip.textContent = '' })
        return node
    }), tip)
    tip.dataset.name = name
}

const coverIcons = { hat: 'item-hat', glasses: 'item-glasses', mask: 'item-mask', top: 'item-top', bottom: 'item-legs' }
function covers() {
    for (const node of $('covers').querySelectorAll('button')) {
        const now = state.covers?.[node.dataset.name] || 'none'
        node.disabled = now === 'none'
        node.classList.toggle('off', now === 'off')
        node.setAttribute('aria-pressed', now === 'off')
    }
}

function shown(value, step) { return step < 1 ? Math.round(value * 100) : value }

function line(label, row, key, send) {
    const box = el('div', null, 'line')
    if (label) box.append(el('small', label))
    const slider = el('input'), number = el('input')
    slider.type = 'range'
    const rail = el('span', null, 'rail')
    const ink = el('span', null, 'fill')
    const paint = () => {
        const span = slider.max - slider.min
        ink.style.transform = `scaleX(${span ? (slider.value - slider.min) / span : 0})`
    }
    rail.append(ink, slider)
    number.type = 'number'
    const plus = key === 'shade' ? 1 : 0 // Shades are counted from one, like in the grid.
    const read = () => plus ? [0, row.shades, 1] : [row.min, row.max, row.step]
    const go = value => {
        const [min, max] = read()
        const next = Math.max(min, Math.min(max, value))
        slider.value = next
        paint()
        number.value = shown(next + plus, row.step)
        send(plus ? { value: row.value, shade: next } : { value: next })
    }
    const move = way => go(Number(slider.value) + way * read()[2])
    slider.addEventListener('input', () => go(slider.valueAsNumber))
    slider.addEventListener('keydown', event => {
        const way = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
        if (!way) return
        event.preventDefault()
        move(way * (event.shiftKey ? 10 : 1))
    })
    number.addEventListener('change', () => {
        if (number.value === '') return go(Number(slider.value))
        go(row.step < 1 ? number.valueAsNumber / 100 : Math.round(number.valueAsNumber) - plus)
    })
    const less = button('‹', () => move(-1)), more = button('›', () => move(1))
    less.tabIndex = more.tabIndex = -1
    box.append(less, rail, more, number)
    const update = () => {
        const [min, max, step] = read()
        Object.assign(slider, { min, max, step })
        slider.value = row[key]
        paint()
        if (document.activeElement !== number || !waiting) number.value = shown(row[key] + plus, row.step)
        box.hidden = max <= min
    }
    return { box, update }
}

function control(row) {
    const box = el('div', null, 'row'), head = el('div', null, 'head'), send = sender(row.id), updates = []
    box.classList.add(row.kind)
    const detail = /^(strength|tint|second|layer)\d+$/.exec(row.id)
    if (detail) box.classList.add('detail', { second: 'tint' }[detail[1]] || detail[1])
    box.dataset.row = row.id
    const caption = detail ? row.label.split('·').pop().trim() : row.label
    const name = el('span', caption), back = illustrate(button('', () => {
        send(row.shades == null ? { value: row.first } : { value: row.first, shade: row.firstShade || 0 })
    }, 'back'), 'reset')
    back.title = words.back
    back.setAttribute('aria-label', words.back)
    head.append(name, back)
    updates.push(() => {
        back.hidden = row.first == null || row.value === row.first && (row.shades == null || (row.shade || 0) === (row.firstShade || 0))
        if (row.names) name.replaceChildren(caption, el('small', row.names[row.value]))
    })
    if (row.portraits) {
        const picture = el('span', null, 'portrait'), image = new Image()
        image.alt = ''
        image.onerror = () => { image.hidden = true }
        image.onload = () => { image.hidden = false }
        illustrate(picture, 'head').append(image)
        box.classList.add('parent')
        box.append(picture)
        updates.push(() => {
            const url = `https://nui-img/${state.portraits}/${row.portraits[row.value]}`
            if (image.src !== url) image.src = url
        })
    }
    box.append(head)
    if (row.kind === 'colour') {
        const grid = el('div', null, 'colours')
        row.colours.forEach((colour, i) => {
            const node = button('', () => send({ value: i }))
            node.style.background = colour
            node.setAttribute('aria-label', row.label + ' ' + (i + 1))
            grid.append(node)
        })
        grid.addEventListener('keydown', event => {
            const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
            if (!direction) return
            event.preventDefault()
            const index = Array.prototype.indexOf.call(grid.children, event.target)
            const next = Math.max(0, Math.min(grid.children.length - 1, index + direction * (event.shiftKey ? 10 : 1)))
            if (index === next) return
            const swatch = grid.children[next]
            swatch.focus({ preventScroll: true })
            swatch.scrollIntoView({ block: 'nearest' })
            swatch.click()
        })
        box.append(grid)
        updates.push(() => [...grid.children].forEach((node, i) => node.classList.toggle('on', i === row.value)))
    } else {
        const main = line(null, row, 'value', send)
        box.append(main.box)
        updates.push(main.update)
    }
    if (row.kind === 'piece') {
        const shade = line(words.shade, row, 'shade', send)
        const star = button(words.star, async () => {
            const result = await ask('star', { id: row.id })
            if (result.row) refresh(result)
        })
        const stars = el('div', null, 'stars')
        const lock = illustrate(button('', () => toggleLock(row.id), 'lock'), 'item-lock')
        const origin = el('small', null, 'origin')
        head.append(origin, star, lock)
        box.append(shade.box, stars)
        updates.push(shade.update, () => {
            star.classList.toggle('on', row.star)
            star.textContent = row.star ? words.starred : words.star
            paintLock(lock, row)
            origin.textContent = source(row)
            stars.hidden = !row.stars.length
            stars.replaceChildren(...row.stars.map(([value, tone]) =>
                button(value + ' · ' + (tone + 1), () => send({ value, shade: tone }), value === row.value && tone === row.shade ? 'on' : '')))
        })
    }
    const update = fresh => {
        Object.assign(row, fresh)
        updates.forEach(run => run())
    }
    update({})
    return { box, update }
}

async function toggleLock(id) {
    const result = await ask('lock', { id })
    if (result.row) refresh(result)
}

function paintLock(node, row) {
    node.classList.toggle('on', row.lock === true)
    node.querySelector('use')?.setAttribute('href', row.lock ? '#ink-item-lock' : '#ink-item-unlock')
    node.title = row.lock ? words.locked : words.lock
    node.setAttribute('aria-label', node.title)
    node.setAttribute('aria-pressed', row.lock === true)
}

// Staff only: the pack and number that limits need.
function source(row) { return row.pack == null ? '' : (row.pack || words.basePack) + ' · ' + row.index }

// The code of the face, below the first page that can use it.
function faceCode() {
    const box = el('div', null, 'faceCode'), code = field(words.faceWear, 400)
    const label = el('span', words.faceCopy), copy = button('', async () => {
        const result = await ask('face')
        if (!result.code) return
        if (!copyText(result.code)) return
        label.textContent = words.faceCopied
        setTimeout(() => { label.textContent = words.faceCopy }, 2000)
    }, 'copy')
    illustrate(copy, 'item-copy').append(label)
    box.append(el('h2', words.face), el('p', words.faceHint, 'quiet'), copy, form(code, async text => {
        problem()
        page(await ask('face', { code: text }))
    }, words.faceWear))
    return box
}

function page(next, label) {
    if (!next.rows) return
    lastRow = null
    $('random').disabled = ['marks', 'ink'].includes(next.page)
    const fresh = state.page !== next.page || state.outfits || $('body').dataset.page !== next.page
    state.page = next.page
    state.outfits = false
    rows = new Map()
    const body = $('body'), keep = body.dataset.page === next.page ? body.scrollTop : 0
    body.dataset.page = next.page
    body.replaceChildren(...next.rows.map(row => {
        const item = control(row)
        rows.set(row.id, item)
        return item.box
    }))
    const first = state.tabs.find(tab => ['head', 'face', 'hair', 'marks'].includes(tab.name))
    if (state.face && first?.name === next.page) body.append(faceCode())
    body.scrollTop = keep
    status(next)
    tabs()
    album.mount(next, label)
    if (fresh) enter($('album').hidden ? body : $('album'), .6, 0)
}

async function open(name, label) {
    const owner = state
    if (owner.dressing) return
    problem()
    $('search').value = ''
    const result = await ask('page', { name })
    if (owner !== state || !result.rows) return
    page(result, label)
    const focus = { ink: 'body', clothes: 'body', accessories: 'chest' }[name] || 'head'
    if ($('album').hidden) mark(focus)
    if (label && $('album').hidden) result.rows?.forEach(row => {
        if (row.label === label) rows.get(row.id).box.scrollIntoView({ block: 'center' })
    })
}

function tabs() {
    const list = state.tabs.map(tab => {
        const node = button(tab.label, () => open(tab.name))
        illustrate(node, 'page-' + tab.name)
        node.classList.toggle('on', !state.outfits && tab.name === state.page)
        return node
    })
    if (state.lists) {
        const node = button(words.outfits, wardrobe)
        illustrate(node, 'page-outfits')
        node.classList.toggle('on', state.outfits === true)
        list.push(node)
    }
    if (state.tabs.some(tab => ['clothes', 'accessories'].includes(tab.name))) {
        const node = illustrate(button(words.marks, starred), 'page-stars')
        node.classList.toggle('on', state.outfits === 'marks')
        list.push(node)
    }
    $('tabs').replaceChildren(...list)
}

// Every marked piece of this place on one page. A click wears it where it belongs.
async function starred() {
    problem()
    const { marked } = await ask('marked')
    if (!marked) return
    album.hide()
    state.outfits = 'marks'
    rows = new Map()
    $('search').value = ''
    const list = []
    let id, box
    for (const item of marked) {
        if (item.id !== id) list.push(el('h2', item.label), box = el('div', null, 'marked'))
        id = item.id
        box.append(button(item.value + ' · ' + (item.shade + 1), async () => {
            if (!(await ask('page', { name: item.page })).rows) return
            await ask('set', { id: item.id, value: item.value, shade: item.shade })
            open(item.page, item.label)
        }))
    }
    if (!list.length) list.push(el('p', words.noMarks, 'quiet'))
    $('body').dataset.page = 'marks-list'
    $('body').replaceChildren(...list)
    $('body').scrollTop = 0
    enter($('body'), .6, 0)
    tabs()
}

// Toolbar clicks move focus before the act request. Remember the row by id,
// including which of the two piece controls the player was using.
let lastRow
$('body').addEventListener('focusin', event => {
    const row = event.target.closest('.row')
    if (!row) return
    lastRow = {
        id: row.dataset.row,
        line: [...row.querySelectorAll('.line')].indexOf(event.target.closest('.line')),
        number: event.target.type === 'number'
    }
})

function restoreRow(point) {
    const row = rows.get(point.id)?.box
    if (!row) return
    const line = row.querySelectorAll('.line')[point.line]
    const target = line && !line.hidden
        ? line.querySelector(point.number ? 'input[type=number]' : 'input[type=range]')
        : row.querySelector('.colours button.on, .line:not([hidden]) input[type=range], .head button')
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'nearest' })
}

async function act(name) {
    problem()
    if (waiting) return
    const outfits = state.outfits
    const point = (name === 'undo' || name === 'redo') && !outfits && $('body').dataset.page === state.page ? lastRow : null
    const result = await ask('act', { name })
    if (!result.rows) return
    if (outfits) return status(result)
    const changed = ['undo','redo','compare'].includes(name) && album.changed(result.rows)
    page(result, changed?.label)
    if (point) restoreRow(point)
}

async function outfit(data) {
    problem()
    const owner = state
    if (owner.dressing) return
    owner.dressing = true
    const result = await ask('outfit', data)
    owner.dressing = false
    if (owner !== state || owner.closed) return
    if (result.lists) {
        state.lists = result.lists
        if (state.outfits === true) wardrobe()
    } else if (result.rows) {
        if (state.outfits) status(result)
        else page(result)
    }
}

// Leaving and deleting share one short-lived confirmation.
let pending
function disarm() {
    if (!pending) return
    const { node, content, timer } = pending
    clearTimeout(timer)
    delete node.dataset.sure
    node.classList.remove('confirm')
    node.replaceChildren(...content)
    pending = null
}

function confirmed(node, question = words.sure) {
    const same = pending?.node === node
    disarm()
    if (same) return true
    pending = { node, content: [...node.childNodes], timer: setTimeout(disarm, 3000) }
    node.dataset.sure = '1'
    node.classList.add('confirm')
    node.textContent = question
    return false
}

for (const type of ['click', 'pointerdown', 'focusin', 'input', 'submit', 'wheel', 'keydown']) {
    document.addEventListener(type, event => {
        if (!pending) return
        const own = pending.node.form && pending.node.form === (event.target.form || event.target)
        if (type === 'submit' && own) return
        if (type === 'keydown') {
            if (own && event.key === 'Enter') return
            if (event.key === 'Escape' && pending.node.id === 'leave' || event.key === 'Enter' && pending.node.id === 'save') return
            if (pending.node === event.target && ['Enter', ' '].includes(event.key)) {
                if (event.repeat) event.preventDefault()
                return
            }
        } else if (type !== 'wheel' && pending.node.contains(event.target)) return
        disarm()
    }, true)
}

// The code of an outfit, copied with a click.
function codeOf(code) {
    const node = illustrate(button(code, () => {
        if (!copyText(code)) return
        node.lastChild.textContent = words.faceCopied
        setTimeout(() => { node.lastChild.textContent = code }, 1500)
    }, 'code'), 'item-copy')
    return node
}

function renewal(name) {
    const node = button(words.update, () => {
        if (confirmed(node)) outfit({ op: 'keep', name, replace: true })
    })
    return node
}

function removal(data) {
    const node = button(words.delete, () => {
        if (confirmed(node)) return outfit({ op: 'drop', ...data })
    })
    return node
}

function field(placeholder, max, className = 'box') {
    const node = el('input', null, className)
    Object.assign(node, { type: 'text', placeholder, maxLength: max, autocomplete: 'off', spellcheck: false })
    return node
}

function form(name, submit, label, ...extra) {
    const box = el('form', null, 'form')
    const node = button(label, () => {})
    node.replaceChildren(el('span', label))
    illustrate(node, 'submit')
    node.type = 'submit'
    box.append(name, ...extra, node)
    box.addEventListener('submit', event => {
        event.preventDefault()
        if (name.value.trim()) submit(name.value.trim(), node)
    })
    return box
}

// A name that is already used asks once before it is replaced.
function store(node, used, data) {
    if (!used) return outfit(data)
    if (confirmed(node, words.replace)) outfit({ ...data, replace: true })
}

function wardrobe() {
    album.hide()
    const fresh = state.outfits !== true || $('body').dataset.page !== 'outfits'
    state.outfits = true
    rows = new Map()
    $('search').value = ''
    const { own, shared, owners } = state.lists, list = [el('h2', words.own)]
    for (const item of own) {
        const box = el('div', null, 'outfit')
        box.append(illustrate(button(item.name, () => outfit({ op: 'wear', name: item.name })), 'page-outfits'),
            item.code ? codeOf(item.code) : button(words.share, () => outfit({ op: 'share', name: item.name })),
            renewal(item.name),
            removal({ name: item.name }))
        list.push(box)
    }
    if (!own.length) list.push(el('p', words.none, 'quiet'))
    const code = field(words.code, 10, 'box short'), received = field(words.name, 24)
    list.push(el('h2', words.keep), form(field(words.name, 24), (name, node) =>
            store(node, own.some(item => item.name === name), { op: 'keep', name }), words.keep),
        el('h2', words.import), form(received, name => outfit({ op: 'import', name, code: code.value.trim() }), words.import, code))
    let owner
    for (const item of shared) {
        if (item.owner !== owner) list.push(el('h2', state.owners[item.owner] || words.shared))
        owner = item.owner
        const box = el('div', null, 'outfit')
        box.append(illustrate(button(item.name, () => outfit({ op: 'wear', name: item.name, owner: item.owner })), 'page-outfits'))
        if (owners.includes(item.owner)) box.append(removal({ name: item.name, owner: item.owner }))
        list.push(box)
    }
    if (owners.length) {
        let chosen = owners[0]
        const grade = field(words.grade, 2, 'box short'), picks = el('div', null, 'form')
        const pick = () => picks.replaceChildren(...owners.map(id =>
            button(state.owners[id] || id, () => { chosen = id; pick() }, id === chosen ? 'on' : '')))
        pick()
        list.push(el('h2', words.issue), picks, form(field(words.name, 24), (name, node) =>
            store(node, shared.some(item => item.owner === chosen && item.name === name),
                { op: 'issue', name, owner: chosen, grade: Math.min(20, parseInt(grade.value, 10) || 0) }), words.issue, grade))
    }
    $('body').dataset.page = 'outfits'
    $('body').replaceChildren(...list)
    if (fresh) enter($('body'), .6, 0)
    tabs()
}

function fold(value) {
    return value.normalize('NFC').replace(/[Iİı]/g, 'i').toLowerCase()
}

function search() {
    const text = fold($('search').value).trim()
    if (album.filter(text)) return
    album.hide()
    if (!text) return state.outfits === 'marks' ? starred() : state.outfits ? wardrobe() : open(state.page)
    rows = new Map()
    const found = state.index.filter(item => fold(item.label).includes(text))
    const titles = Object.fromEntries(state.tabs.map(tab => [tab.name, tab.label]))
    $('body').dataset.page = 'search'
    $('body').replaceChildren(...found.map(item => {
        const node = button(item.label, () => open(item.page, item.label), 'found')
        node.append(el('small', titles[item.page]))
        return node
    }))
    if (!found.length) $('body').append(el('p', words.nothing, 'quiet'))
}

function mark(name) {
    focuses.forEach((key, i) => $('focus').children[i].classList.toggle('on', key === name))
}

function leave() {
    if (state.changed && !confirmed($('leave'))) return
    ask('finish', { save: false })
}

async function save() {
    if (waiting) return
    if (veiled) return unveil() // Nobody pays for something hidden.
    problem()
    if (state.price && state.changed && !confirmed($('save'), words.pay.replace('%s', coins(state.price)))) return
    disarm()
    await ask('finish', { save: true })
}

function start(data) {
    state = data
    waiting = 0
    words = data.words
    disarm()
    problem()
    $('title').textContent = words.title
    $('search').placeholder = words.search
    const hints = words.keys.split('|')
    const signs = ['drag', 'wheel', 'arrows', 'shift']
    unveil()
    glides.clear()
    $('keys').replaceChildren(...hints.map((hint, index) => {
        const phrase = el('span', hint.trim())
        if (hints.length === signs.length) phrase.prepend(illustrate(el('kbd'), signs[index]))
        return phrase
    }), ...[['A D', words.turn], ['B', words.before]].map(keyHint))
    $('focus').replaceChildren(...focuses.map(name => illustrate(button(words[name], () => { mark(name); ask('camera', { focus: name }) }), name)))
    iconRow($('covers'), words.undress, Object.keys(coverIcons).map(name => ({ name, icon: coverIcons[name],
        label: () => words[(state.covers?.[name] === 'off' ? 'on' : 'off') + (['top', 'bottom'].includes(name) ? 'Cloth' : '')].replace('%s', words[name]), run: () => cover(name) })))
    iconRow($('stand'), words.stand, [
        ...[['around', 'X'], ['table', 'T'], ['pose', 'C'], ['light', 'L']].map(([name, key]) =>
            ({ name, key, icon: name, label: () => words[name], run: () => stand(name) })),
        { name: 'sound', icon: data.silent ? 'silent' : 'sound', label: () => state.silent ? words.silent : words.sound, run: sound },
        { name: 'hide', key: 'H', icon: 'hide', label: () => words.hide, run: veil }
    ])
    const tools = ['undo', 'redo', 'random', 'compare', 'reset'].map(name => {
        const node = button(words[name], () => act(name))
        node.id = name
        illustrate(node, name)
        return node
    })
    $('tools').replaceChildren(...tools)
    const end = button(data.first ? words.cancel : words.discard, leave), keep = button(data.first ? words.seal : words.save, save, 'main')
    end.id = 'leave'
    keep.id = 'save'
    illustrate(keep, 'save')
    $('ends').replaceChildren(end, keep)
    for (const move of closing) move.cancel()
    closing = []
    $('stage').hidden = false
    album.reset()
    page(data)
    enter($('stage'), 0, 0, 260)
    enter($('chapters'), -1.6, 0, 320)
    enter($('panel'), 1.6, 0, 320)
    enter(document.querySelector('footer'), 0, 1.2, 320)
    pad.listen()
    if ($('album').hidden) mark({ ink: 'body', clothes: 'body', accessories: 'chest' }[data.page] || 'head')
}

function keyHint([key, text]) {
    const hint = el('span', text)
    for (const k of key.split(' ').reverse()) hint.prepend(el('kbd', k, 'catalogueKey'))
    return hint
}

async function cover(name) {
    const result = await ask('cover', { name })
    if (!result.covers) return
    state.covers = result.covers
    covers()
}

async function stand(name) {
    const result = await ask('camera', { act: name })
    if (name === 'table') $('stand').querySelector('[data-name=table]').classList.toggle('on', result.on === true)
}

async function sound() {
    const result = await ask('sound')
    state.silent = result.silent === true
    $('stand').querySelector('[data-name=sound] use').setAttribute('href', state.silent ? '#ink-silent' : '#ink-sound')
}

// H leaves only the wizard on the screen, B shows the look from before for as long as it is held.
let veiled = false, before = false
function note(...parts) {
    $('note').hidden = !parts.length
    $('note').replaceChildren(...parts)
}
function veil() {
    veiled = !veiled
    $('stage').classList.toggle('veiled', veiled)
    if (veiled) document.activeElement.blur()
    note(...veiled ? [keyHint(['H', words.show])] : [])
}
function unveil() {
    veiled = before = false
    $('stage').classList.remove('veiled')
    note()
}
function peek(on) {
    if (before === on) return
    before = on
    note(...on ? [el('span', words.before)] : veiled ? [keyHint(['H', words.show])] : [])
    ask('before', { on })
}

// The camera receives at most one move per frame.
const view = $('view')
let drag = null, moved = null
function camera(change) {
    if (!moved) requestAnimationFrame(() => {
        const data = moved
        moved = null
        ask('camera', data)
    })
    moved = moved || { x: 0, y: 0, zoom: 0 }
    for (const key in change) moved[key] = Math.max(-2, Math.min(2, moved[key] + change[key]))
}
view.addEventListener('pointerdown', event => {
    drag = [event.clientX, event.clientY]
    view.setPointerCapture(event.pointerId)
    view.classList.add('held')
})
view.addEventListener('pointermove', event => {
    if (!drag) return
    camera({ x: (event.clientX - drag[0]) / innerWidth, y: (event.clientY - drag[1]) / innerHeight })
    drag = [event.clientX, event.clientY]
})
for (const name of ['pointerup', 'pointercancel']) view.addEventListener(name, () => {
    drag = null
    view.classList.remove('held')
})
view.addEventListener('dblclick', async event => {
    const { focus } = await ask('camera', { pick: event.clientY / innerHeight })
    if (focus) mark(focus)
})
view.addEventListener('wheel', event => camera({ zoom: Math.sign(event.deltaY) }))
$('search').addEventListener('input', search)

function neighbour(way) {
    const list = [...$('body').querySelectorAll('.line:not([hidden]) input[type=range], .colours button.on')]
    if (!list.length) return
    const at = list.indexOf(document.activeElement)
    const next = list[at < 0 ? 0 : (at + way + list.length) % list.length]
    next.focus({ preventScroll: true })
    next.scrollIntoView({ block: 'nearest' })
}

// The next page in the order of the tabs.
function step(way) {
    const list = [...$('tabs').children], at = list.findIndex(node => node.classList.contains('on'))
    list[(at + way + list.length) % list.length]?.click()
}

let turning = 0
function turn(way) {
    if (turning !== way) ask('camera', { turn: turning = way })
}
const letters = { t: () => stand('table'), x: () => stand('around'), c: () => stand('pose'), l: () => stand('light'), h: veil }
const turns = { a: -1, d: 1 }
addEventListener('keyup', event => {
    if ($('stage').hidden) return
    const key = event.key.toLowerCase()
    if (key === 'b') peek(false)
    if (turns[key] === turning) turn(0)
})
addEventListener('blur', () => {
    if ($('stage').hidden) return
    peek(false)
    turn(0)
})

addEventListener('keydown', event => {
    if ($('stage').hidden || closing.length) return
    const typing = document.activeElement.matches('input:not([type=range])')
    if (event.key === 'Escape') {
        if (event.repeat) return
        if (typing) return document.activeElement.blur()
        if (veiled) return veil()
        return leave()
    }
    if (event.ctrlKey && !typing && (event.key === 'z' || event.key === 'y')) {
        event.preventDefault()
        return act(event.key === 'z' ? 'undo' : 'redo')
    }
    if (!typing && album.key(event)) {
        event.preventDefault()
        return
    }
    if (!typing && !event.ctrlKey && !event.altKey && !event.metaKey) {
        const key = event.key.toLowerCase()
        const run = key === 'b' ? () => peek(true) : turns[key] ? () => turn(turns[key]) : letters[key]
            || { pageup: () => step(-1), pagedown: () => step(1) }[key]
        if (run) {
            event.preventDefault()
            if (!event.repeat) run()
            return
        }
        if (!$('album').hidden && /^\d$/.test(key)) return $('search').focus() // The digit lands in the field, which jumps to that number.
    }
    if (typing || event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    neighbour(event.key === 'ArrowDown' ? 1 : -1)
})

// The gamepad presses the same keys. Nothing runs without a pad or with the screen closed.
const pad = (() => {
    const keys = { 1: 'Escape', 2: 'b', 3: 'f', 4: 'q', 5: 'e', 6: 'PageUp', 7: 'PageDown', 8: 'h', 10: 'x', 11: 't',
        12: 'ArrowUp', 13: 'ArrowDown', 14: 'ArrowLeft', 15: 'ArrowRight' }
    const held = {}, first = 380, again = 110, dead = .18
    let polling = false
    const find = () => [...navigator.getGamepads()].find(Boolean)
    const press = (type, key) => (document.activeElement || document.body).dispatchEvent(
        new KeyboardEvent(type, { key, bubbles: true, cancelable: true }))
    const stick = value => Math.abs(value || 0) < dead ? 0 : value
    function poll(now) {
        const found = find()
        if ($('stage').hidden || !found) {
            if (held.turn) turn(0)
            for (const index in keys) if (held[index]) press('keyup', keys[index])
            for (const key in held) delete held[key]
            polling = false
            return
        }
        for (const index in keys) {
            const down = found.buttons[index]?.pressed === true, key = keys[index]
            if (down && !held[index]) {
                press('keydown', key)
                held[index] = now + first
            } else if (down && index > 11 && now > held[index]) {
                press('keydown', key)
                held[index] = now + again
            } else if (!down && held[index]) {
                press('keyup', key)
                held[index] = 0
            }
        }
        const start = found.buttons[9]?.pressed === true, undo = found.buttons[0]?.pressed === true
        if (start && !held[9]) save()
        if (undo && !held[0] && !$('undo').disabled) act('undo')
        held[9] = start
        held[0] = undo
        const [x, y, rx, ry] = found.axes.map(stick)
        if (rx || ry || y) camera({ x: rx * .012, y: ry * .012, zoom: y * .25 })
        if (x || held.turn) turn(held.turn = Math.sign(x))
        requestAnimationFrame(poll)
    }
    function listen() {
        if (polling || $('stage').hidden || !find()) return
        polling = true
        requestAnimationFrame(poll)
    }
    addEventListener('gamepadconnected', listen)
    return { listen }
})()

addEventListener('message', event => {
    if (event.data.action === 'loaded') return album.loaded(event.data.data)
    if (event.data.action === 'close') return shut()
    if (event.data.action !== 'open') return
    try {
        start(event.data.data)
        ask('opened', { ticket: state.ticket })
    } catch (error) { // A half drawn page must never stay over the game.
        shut(true)
        ask('finish', { save: false })
        throw error
    }
})

// The screen fades while the camera walks back. now: at once, for a page that could not be drawn.
let closing = []
function shut(now) {
    if (state) state.closed = true
    const stage = $('stage')
    const end = () => {
        closing = []
        stage.hidden = true
        disarm()
        album.hide()
        unveil()
        turning = 0
    }
    if (now || still || stage.hidden || veiled) return end()
    if (closing.length) return
    const move = (node, x, y) => node.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translate(${x}rem, ${y}rem)` }],
        { duration: 200, easing: 'ease-in', fill: 'forwards' })
    closing = [move(stage, 0, 0), move($('chapters'), -1.2, 0), move($('panel'), 1.2, 0)]
    const mine = closing
    setTimeout(() => { // A timer, because a page that is not drawn never ends its animations.
        if (closing !== mine) return // Opened again meanwhile.
        end()
        for (const one of mine) one.cancel()
    }, 200)
}

// The catalogue is optional. The original controls remain the source of row
// values, including when the player returns to the slider view.
const pieceKinds = {
    part12: 'top', part9: 'shirt', part4: 'arms', part5: 'legs',
    part7: 'shoes', part8: 'scarf', part6: 'bag', part2: 'mask',
    prop1: 'hat', prop2: 'glasses', prop3: 'earring', prop4: 'watch', prop5: 'bracelet', part11: 'crest', part10: 'vest'
}
const album = (() => {
    const kind = row => pieceKinds[row.id] || 'none'
    const panel = $('panel'), grid = $('pictures'), tiles = $('tiles')
    const strip = $('shades'), samples = $('samples')
    const focusFor = {
        bag: 'back', watch: 'leftWrist', bracelet: 'rightWrist',
        hat: 'head', mask: 'head', earring: 'head', glasses: 'head',
        legs: 'legs', shoes: 'feet'
    }
    const catalogues = new Map(), failed = new Set()
    const positions = new Map(), selections = new Map(), queues = new Map()
    let pieces = [], current, catalogue, values = [], marked = new Map()
    let height = 0, stride = 0, onlyStars = false, numeric = '', baseKeys
    let preferRows = false, filling = null, counted = () => {}
    try { preferRows = localStorage.getItem('ddwz.appearance.view') === 'rows' } catch {}

    function icon(node, name, label) {
        node.title = label
        node.setAttribute('aria-label', label)
        return illustrate(node, 'item-' + name)
    }
    icon($('showPhotos'), 'grid', '')
    icon($('showRows'), 'list', '')
    icon($('favorites'), 'star', '')
    icon($('lock'), 'lock', '')
    icon($('fill'), 'load', '')

    function reset() {
        hide()
        positions.clear()
        selections.clear()
        queues.clear()
        catalogues.clear()
        failed.clear()
        onlyStars = false
        filling = null
        baseKeys = [...$('keys').children]
        for (const [id, word] of [['showPhotos','photos'], ['showRows','rows'], ['favorites','favorites'], ['fill','load']]) {
            $(id).title = words[word] || ''
            $(id).setAttribute('aria-label', $(id).title)
        }
        $('shadeLabel').textContent = words.shade
    }
    // The game shows no title bubbles, so the words of an icon take the place of the count.
    for (const node of $('worn').parentNode.querySelectorAll('button')) {
        node.addEventListener('pointerenter', () => { const count = $('worn').querySelector('.count'); if (count) count.textContent = node.title })
        node.addEventListener('pointerleave', () => counted())
    }

    function hints() {
        if (!current) return
        const commands = $('album').hidden
            ? [['P', words.photos]]
            : [['', words.choosePiece], ['Q E', words.shade], ['F', words.star], ['P', words.rows]]
        const hints = commands.map(([key, text]) => {
            if (key) return keyHint([key, text])
            const hint = el('span', text)
            hint.prepend(illustrate(el('kbd'), 'directions'))
            return hint
        })
        $('keys').replaceChildren(...($('album').hidden ? baseKeys : [...baseKeys.slice(0, 2), ...baseKeys.slice(-2)]), ...hints)
    }

    function positionKey() { return current.id + (onlyStars ? ':star' : '') }
    function remember() {
        if (current && !$('album').hidden && !numeric && height) {
            positions.set(positionKey(), { top: grid.scrollTop / height, worn: current.value })
        }
    }
    function hide() {
        remember()
        if (current) $('keys').replaceChildren(...baseKeys)
        $('search').placeholder = words.search
        current = catalogue = null
        pieces = []
        numeric = ''
        $('album').hidden = $('showPhotos').hidden = true
        $('body').hidden = false
        panel.classList.remove('withPhotos', 'withSwitch')
        for (const node of [...tiles.children, ...samples.children]) discard(node)
    }

    function mount(next, label) {
        const previousKind = current?.id
        hide()
        if (!state.photos || !['clothes','accessories'].includes(next.page)) return
        pieces = next.rows.filter(row => row.kind === 'piece')
        if (!pieces.length) return
        const selected = pieces.find(r => r.label === label) ||
            pieces.find(r => r.id === selections.get(next.page)) || pieces[0]
        $('kinds').replaceChildren(...pieces.map(row => {
            const node = button(kind(row) === 'scarf' ? words.scarf || row.label : row.label, () => select(row))
            node.dataset.id = row.id
            return icon(node, kind(row), row.label)
        }))
        current = selected
        viewMode(previousKind !== selected.id)
    }

    function viewMode(moveCamera = true) {
        if (!current) return
        remember()
        if (numeric) $('search').value = numeric = ''
        panel.classList.toggle('withPhotos', !preferRows)
        panel.classList.toggle('withSwitch', preferRows)
        $('album').hidden = preferRows
        $('body').hidden = $('showPhotos').hidden = !preferRows
        $('search').placeholder = preferRows ? words.search : words.searchPieces
        hints()
        if (preferRows) {
            for (const node of [...tiles.children, ...samples.children]) discard(node)
            const target = rows.get(current.id)?.box
            if (target && moveCamera) target.scrollIntoView({ block: 'nearest' })
        } else select(current, moveCamera)
    }

    function toggle() {
        preferRows = !preferRows
        try { localStorage.setItem('ddwz.appearance.view', preferRows ? 'rows' : 'photos') } catch {}
        if (!preferRows && lastRow) current = pieces.find(r => r.id === lastRow.id) || current
        viewMode()
    }

    function select(row, moveCamera = true) {
        const fresh = current !== row
        if (fresh) remember()
        glides.delete(grid)
        glides.delete(strip)
        if (current?.id !== row.id) for (const node of [...tiles.children, ...samples.children]) discard(node)
        current = row
        selections.set(state.page, row.id)
        if (numeric) $('search').value = numeric = ''
        for (const node of $('kinds').children) node.classList.toggle('on', node.dataset.id === row.id)
        const focus = focusFor[kind(row)] || 'chest'
        if (moveCamera) {
            mark(focus)
            ask('camera', { focus })
        }
        catalogue = null
        const key = JSON.stringify([state.photos, state.gender, row.id])
        if (!catalogues.has(key)) catalogues.set(key, ask('photos', { id: row.id }))
        catalogues.get(key).then(result => {
            if (current !== row || $('album').hidden) return
            catalogue = result
            if (!result.keys) catalogues.delete(key)
            if (result.closed?.length) update('restore')
            else draw()
        })
        update('restore')
        if (fresh) enter(tiles, 0, .5, 160)
    }

    function address(value, tone) {
        const entry = catalogue?.keys?.[value]
        if (!entry || value < 0) return ''
        const [folder, idx] = entry
        const parts = { gender: state.gender, slot: catalogue.slot, folder, idx: String(idx).padStart(3, '0'), shade: tone }
        return state.photos.replace(/\{(gender|slot|folder|idx|shade)\}/g, (_, key) => parts[key])
    }

    // Only visible cells own images. A detached or reassigned cell never retries.
    function discard(root) {
        for (const image of root.querySelectorAll('img:not(.loaded)')) {
            image.onerror = image.onload = null
            image.removeAttribute('src')
        }
        root.remove()
    }

    function photo(node, url, fallback) {
        const token = current.id + ':' + (catalogue ? url : 'loading')
        if (node.dataset.src === token) return
        node.dataset.src = token
        node.querySelector('.missing')?.remove()
        const missingKind = kind(current)
        function missing() {
            const mark = illustrate(el('span', null, 'missing'), 'item-' + missingKind)
            node.prepend(mark)
        }
        const previous = node.querySelector('img')
        if (previous) {
            previous.onerror = previous.onload = null
            previous.removeAttribute('src')
            previous.remove()
        }
        const image = new Image()
        image.alt = ''
        image.decoding = 'async'
        image.style.opacity = '0'
        let tries = 0, failedAt = 0
        function load() {
            if (!url || failed.has(url)) {
                if (!fallback) {
                    image.remove()
                    return missing()
                }
                url = fallback
                fallback = ''
                tries = 0
                return load()
            }
            image.src = url
        }
        image.onload = () => {
            image.style.opacity = '1'
            image.classList.add('loaded')
        }
        image.onerror = () => {
            if (!image.isConnected) return
            if (tries < 2) {
                if (!tries) failedAt = performance.now()
                const delay = failedAt + [1000, 4000][tries++] - performance.now()
                setTimeout(() => { if (image.isConnected) load() }, Math.max(0, delay))
            } else {
                failed.add(url)
                url = ''
                load()
            }
        }
        if (url) {
            node.prepend(image)
            load()
        } else if (catalogue) missing()
    }

    // Number 0 of a crest or vest shows nothing on the body.
    function empty(value) { return value === -1 || value === 0 && ['crest', 'vest'].includes(kind(current)) }

    function makeTile(value) {
        const box = el('div', null, 'tile')
        box.dataset.value = value
        const wear = button('', () => choose(value), 'wear')
        const art = el('span', null, 'picture')
        if (empty(value)) illustrate(art, 'item-none')
        wear.append(art, el('span', empty(value) ? words.noPiece : value))
        box.append(wear)
        if (!empty(value)) box.append(icon(button('', () => toggleStar(value), 'pin'), 'star', words.star))
        return box
    }

    function paintTile(box, value) {
        const on = current.value === value
        const tone = on ? current.shade || 0 : marked.get(value) || 0
        box.classList.toggle('on', on)
        box.firstChild.setAttribute('aria-pressed', on)
        if (empty(value)) return
        const pin = box.lastChild
        const full = on ? isMarked(value, tone) : marked.has(value)
        pin.classList.toggle('on', full)
        pin.classList.toggle('other', !full && marked.has(value))
        pin.setAttribute('aria-pressed', full)
        photo(box.querySelector('.picture'), address(value, tone), tone ? address(value, 0) : '')
    }

    // Reconcile the viewport by number, retaining decoded images and keyboard focus.
    function windowed(parent, items, build, paint) {
        const nodes = new Map([...parent.children].map(n => [Number(n.dataset.value), n]))
        for (const [value, node] of nodes) if (!items.includes(value)) discard(node)
        items.forEach((value, i) => {
            const node = nodes.get(value) || build(value)
            if (parent.children[i] !== node) parent.insertBefore(node, parent.children[i] || null)
            paint(node, value, i)
        })
    }

    function draw() {
        if (!current || $('album').hidden || !height) return
        const start = Math.floor((grid.scrollTop + .51) / height) * 4
        const end = Math.ceil((grid.scrollTop + grid.clientHeight - .51) / height) * 4
        windowed(tiles, values.slice(start, end), makeTile, (box, value, i) => {
            box.style.top = Math.floor((start + i) / 4) * height + 'px'
            box.style.left = (i % 4) * 25 + '%'
            paintTile(box, value)
        })
        drawShades()
    }

    function drawShades() {
        if (!current || $('album').hidden || !stride) return
        const start = Math.floor(strip.scrollLeft / stride)
        const end = Math.min((current.shades || 0) + 1, Math.ceil((strip.scrollLeft + strip.clientWidth - .51) / stride))
        const tones = Array.from({ length: end - start }, (_, i) => i + start)
        windowed(samples, tones, tone => {
            const node = button('', () => changeShade(tone), 'sample')
            node.dataset.value = tone
            node.setAttribute('aria-label', words.shade + ' ' + (tone + 1))
            node.append(el('span', tone + 1))
            return node
        }, (node, tone) => {
            node.style.left = tone * stride + 'px'
            node.classList.toggle('on', tone === current.shade)
            node.setAttribute('aria-pressed', tone === current.shade)
            photo(node, address(current.value, tone))
            const star = node.querySelector('.shadeStar')
            if (isMarked(current.value, tone)) {
                if (!star) node.append(illustrate(el('span', null, 'shadeStar'), 'item-star'))
            } else star?.remove()
        })
    }

    function reveal(scroller, index, size, vertical, center, soft) {
        if (index < 0) return
        const pos = vertical ? 'scrollTop' : 'scrollLeft'
        const extent = vertical ? scroller.clientHeight : scroller.clientWidth
        const first = index * size, last = first + size
        const move = goal => soft ? glide(scroller, pos, goal) : (scroller[pos] = goal)
        const now = glides.get(scroller) ?? scroller[pos]
        if (center) move(first - Math.floor(extent / size / 2 + .01) * size)
        else if (first < now - 1) move(first)
        else if (last > now + extent + 1) move(last - extent)
    }

    function update(mode) {
        if (!current || $('album').hidden || !grid.clientHeight) return
        const { min, max, value, shade = 0, shades = 0, stars } = current
        marked = new Map(stars)
        values = Array.from({length: max - min + 1}, (_, i) => min + i)
        const closed = new Set(catalogue?.closed)
        values = values.filter(v => v === value || !closed.has(v))
        if (onlyStars) values = values.filter(v => marked.has(v))
        const count = values.filter(v => !empty(v)).length
        if (numeric) values = values.filter(v => String(v).startsWith(numeric))
        $('worn').textContent = empty(value) ? words.noPiece : value
        $('worn').append(el('small', '', 'count'))
        counted = () => {
            const node = $('worn').querySelector('.count')
            if (node) node.textContent = (onlyStars ? words.marked : words.pieces).replace('%s', count)
            progress()
        }
        counted()
        $('worn').append(el('small', source(current), 'origin'))
        paintLock($('lock'), current)
        progress()
        $('favorites').classList.toggle('on', onlyStars)
        $('favorites').setAttribute('aria-pressed', onlyStars)
        $('noPieces').hidden = values.length > 0
        $('noPieces').textContent = onlyStars && !numeric ? words.noFavorites : words.nothing
        $('shadeNumber').textContent = shade + 1 + ' / ' + (shades + 1)
        $('prevTone').disabled = shade <= 0
        $('nextTone').disabled = shade >= shades
        const oldIndex = height ? Math.round(grid.scrollTop / height) : 0, oldHeight = height
        height = grid.clientHeight / (grid.clientHeight < grid.clientWidth ? 4 : 5)
        stride = strip.clientWidth / 7
        tiles.style.height = Math.ceil(values.length / 4) * height + 'px'
        tiles.style.setProperty('--pitch', height + 'px')
        samples.style.width = stride * (shades + 1) + 'px'
        samples.style.setProperty('--stride', stride + 'px')
        const saved = positions.get(positionKey())
        if (mode === 'restore' || mode === 'center' || height !== oldHeight) glides.delete(grid)
        if (!glides.has(grid)) grid.scrollTop = (mode === 'restore' ? Math.round(saved?.top || 0) : oldIndex) * height
        if (mode === 'center' || mode === 'wear' || (mode === 'restore' && saved?.worn !== value)) {
            reveal(grid, Math.floor(values.indexOf(value) / 4), height, true, mode === 'center' || (!saved && mode === 'restore'), mode === 'wear')
        }
        reveal(strip, shade, stride, false, false, mode === 'wear')
        draw()
    }

    function isMarked(value, shade) {
        return current.stars.some(([v, s]) => v === value && s === shade)
    }

    // Keep star operations ordered, coalescing only successive wear requests.
    async function enqueue(request) {
        const row = current
        if (!queues.has(row.id)) queues.set(row.id, { pending: [], busy: false })
        const queue = queues.get(row.id)
        if (!request.star) {
            const tail = queue.pending[queue.pending.length - 1]
            if (tail && !tail.star) queue.pending.pop()
            queue.cursor = request
        }
        queue.pending.push(request)
        if (queue.busy) return
        queue.busy = true
        while (queue.pending.length) {
            const target = queue.pending.shift()
            const { value, shade, star, center } = target
            if (!star && row.value === value && row.shade === shade) {
                if (current === row && center) update('center')
                continue
            }
            const result = await ask(star ? 'star' : 'set', { id: row.id, value, shade })
            if (queues.get(row.id) !== queue) return
            if (result.row) {
                refresh(result)
                if (current === row && (star || target === queue.cursor)) {
                    update(star ? '' : center ? 'center' : 'wear')
                }
            }
        }
        queue.busy = false
        queue.cursor = null
    }

    function toggleStar(value) {
        if (value < 0) return
        const shades = value === current.value ? [current.shade] :
            current.stars.filter(([v]) => v === value).map(([, s]) => s)
        if (!shades.length) shades.push(0)
        for (const shade of shades) enqueue({ value, shade, star: true })
    }

    function cursor() { return queues.get(current.id)?.cursor || current }
    function choose(value) {
        const active = cursor()
        const shade = value === active.value ? active.shade : marked.get(value) || 0
        const center = !!numeric
        if (center) {
            $('search').value = numeric = ''
            $('search').blur()
        }
        enqueue({ value, shade, center })
    }
    function changeShade(tone) {
        if (cursor().value !== current.value) return
        enqueue({ value: current.value, shade: Math.min(current.shades, Math.max(0, tone)) })
    }
    function filter(text) {
        if (!current || $('album').hidden || !/^-?\d*$/.test(text)) return false
        if (!numeric && text) remember()
        numeric = text
        if (text) grid.scrollTop = 0
        update(text ? '' : 'restore')
        return true
    }
    function key(event) {
        if (!current || event.altKey || event.metaKey || event.ctrlKey) return false
        const k = event.key.toLowerCase()
        if (k === 'p') {
            if (!event.repeat) toggle()
            return true
        }
        if ($('album').hidden) return false
        const move = {arrowup:-4, arrowdown:4, arrowleft:-1, arrowright:1}[k]
        const active = cursor()
        if (k === 'tab') {
            const at = pieces.indexOf(current) + (event.shiftKey ? -1 : 1)
            select(pieces[(at + pieces.length) % pieces.length])
        } else if (move) {
            if (values.length) {
                const at = values.indexOf(active.value)
                const index = at < 0 ? 0 : Math.max(0, Math.min(values.length - 1, at + move * (event.shiftKey ? 10 : 1)))
                choose(values[index])
            }
        } else if (k === 'q' || k === 'e') changeShade(active.shade + (k === 'q' ? -1 : 1))
        else if (k === 'f') {
            if (!event.repeat) toggleStar(current.value)
        } else return false
        return true
    }
    $('favorites').addEventListener('click', () => {
        remember()
        onlyStars = !onlyStars
        update('restore')
    })
    // Loads all pieces of this kind ahead. A second click stops it.
    $('fill').addEventListener('click', async () => {
        const row = current
        if (!row) return
        const result = await ask('load', { id: row.id })
        if (current !== row) return
        filling = result.loading ? { id: row.id } : null
        progress()
    })
    function progress() {
        const node = $('worn').querySelector('.count')
        $('fill').classList.toggle('on', filling !== null)
        if (node && filling?.total && filling.id === current?.id) node.textContent = words.loading.replace('%s', filling.done + ' / ' + filling.total)
    }
    function loaded(data) {
        if (filling?.id !== data.id) return
        filling = data
        progress()
        if (data.done >= data.total) setTimeout(() => {
            if (filling !== data) return
            filling = null
            progress()
        }, 1500)
    }
    $('lock').addEventListener('click', async () => {
        await toggleLock(current.id)
        update()
    })
    $('prevTone').addEventListener('click', () => changeShade(cursor().shade - 1))
    $('nextTone').addEventListener('click', () => changeShade(cursor().shade + 1))
    $('showPhotos').addEventListener('click', toggle)
    $('showRows').addEventListener('click', toggle)
    $('search').addEventListener('keydown', event => {
        if (numeric && event.key === 'Enter' && values.length) {
            event.preventDefault()
            choose(values[0])
        }
    })
    let snap
    grid.addEventListener('wheel', event => {
        if (!event.deltaY || !height) return
        event.preventDefault()
        const last = Math.max(0, Math.ceil((tiles.offsetHeight - grid.clientHeight) / height - .01))
        const now = Math.round((glides.get(grid) ?? grid.scrollTop) / height)
        glide(grid, 'scrollTop', Math.min(last, Math.max(0, now + Math.sign(event.deltaY))) * height)
    }, { passive: false })
    grid.addEventListener('scroll', () => {
        draw()
        clearTimeout(snap)
        snap = setTimeout(() => {
            if (height && !glides.has(grid)) glide(grid, 'scrollTop', Math.round(grid.scrollTop / height) * height)
        }, 90)
    })
    strip.addEventListener('scroll', drawShades)
    strip.addEventListener('wheel', event => {
        if (event.deltaY && strip.scrollWidth > strip.clientWidth) {
            event.preventDefault()
            const last = Math.max(0, strip.scrollWidth - strip.clientWidth), now = glides.get(strip) ?? strip.scrollLeft
            glide(strip, 'scrollLeft', Math.min(last, Math.max(0, now + Math.sign(event.deltaY) * stride)))
        }
    }, { passive: false })
    new ResizeObserver(() => update()).observe(grid)
    function changed(list) {
        if (!current || preferRows) return
        const differences = list.filter(row => {
            const old = pieces.find(item => item.id === row.id)
            return old && (old.value !== row.value || old.shade !== row.shade)
        })
        // A top brings its arms along, which still counts as one change.
        const top = differences.find(row => row.id === 'part12')
        if (differences.length === 1 || top && differences.length === 2 && differences.some(row => row.id === 'part4')) return top || differences[0]
    }
    return { reset, mount, hide, key, filter, changed, loaded }
})()

if (typeof GetParentResourceName === 'function') ask('ready')
