import { renderFields } from './forms.js'

const stage = document.getElementById('stage')
const hint = document.getElementById('hint')
const notices = document.getElementById('notices')
const endpoint = 'https://' + GetParentResourceName() + '/'
let words
let view
let revision = 0
let navigate
let pending = false
let lastClick = -Infinity
let lastPress = -Infinity
let draftTimer

const color = value => typeof value === 'string' && CSS.supports('color',value) && !value.includes('var(')

// Painted objects that stand in for the matching line icons.
const relics = {'book-open':'tome',book:'tome',feather:'quill','feather-pointed':'quill',scroll:'scroll',star:'orrery',
    compass:'compass','shield-halved':'ward',hourglass:'glass','wand-magic-sparkles':'wand',key:'key',flask:'elixir',
    moon:'sign-info',heart:'healing',droplet:'elixir',user:'jewel','bag-shopping':'key'}

function glyph(name) {
    const shape = Object.prototype.hasOwnProperty.call(ddwzIcons,name) && ddwzIcons[name]
    if (!shape) return
    const make = tag => document.createElementNS('http://www.w3.org/2000/svg',tag)
    const svg = make('svg'), path = make('path')
    svg.setAttribute('viewBox',`0 0 ${shape[0]} ${shape[1]}`)
    svg.setAttribute('class','glyph')
    svg.setAttribute('aria-hidden','true')
    path.setAttribute('d',shape[2])
    svg.append(path)
    return svg
}

const iconName = opts => typeof opts?.icon === 'string' ? opts.icon : ''

function symbol(opts, painted) {
    const relic = painted && !opts.iconColor && relics[iconName(opts)]
    const shape = relic ? el('span','relic') : glyph(iconName(opts))
    if (!shape) return
    if (relic) shape.style.setProperty('--relic',`var(--ddwz-${relic})`)
    const holder = el('span','symbol')
    holder.dataset.motion = opts.iconAnimation || ''
    if (color(opts.iconColor)) holder.style.color = opts.iconColor
    holder.append(shape)
    return holder
}

function decorate(node, opts) {
    for (const key of ['color','backgroundColor','borderColor']) {
        const value = opts?.style?.[key]
        if (color(value)) node.style[key] = value
    }
}

function el(tag, className, text) {
    const node = document.createElement(tag)
    if (className) node.className = className
    if (text != null) node.textContent = text
    return node
}

function button(name, text, run) {
    const node = el('button', name, text)
    node.type = 'button'
    node.addEventListener('click', run)
    return node
}

function timed(node, duration, elapsed) {
    node.style.setProperty('--duration', duration + 'ms')
    node.style.setProperty('--elapsed', -elapsed + 'ms')
}

async function post(name, body = {}) {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 4000)
    try {
        const response = await fetch(endpoint + name, {
            method: 'POST', headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: JSON.stringify(body), signal: controller.signal
        })
        if (!response.ok) throw new Error()
        return await response.json()
    } finally {
        clearTimeout(timeout)
    }
}

async function connect() {
    try {
        if (!(await post('ready')).ok || !(await post('sync')).ok) throw new Error()
    } catch {
        setTimeout(connect, 750)
    }
}

async function act(op, extra = {}) {
    const current = view
    if (!current || current.kind === 'progress' || pending) return
    pending = true
    const payload = { ticket: current.ticket, revision: current.revision, op, ...extra }
    try {
        const result = await post('action', payload)
        if (view !== current) return
        if (result.error === 'stale') {
            connect()
        } else if (!result.ok) {
            pending = false
            return result
        }
    } catch {
        if (view === current) connect()
    }
}

function cancel() {
    act('cancel')
}

function back() {
    if (view.back) act('back')
    else cancel()
}

function draft(data, values) {
    clearTimeout(draftTimer)
    draftTimer = setTimeout(() => {
        if (view !== data || pending) return
        const extra = values()
        if (extra) post('action', { op: 'draft', ticket: data.ticket, revision: data.revision, ...extra })
            .catch(() => {})
    }, 100)
}

function header(parent, data) {
    const head = el('header', 'panel-head')
    if (data.back) {
        const node = button('corner back', null, back)
        node.setAttribute('aria-label', words.back)
        node.append(glyph('chevron-left'))
        head.append(node)
    }
    head.append(el('h1', 'title', data.title))
    if (data.kind === 'context' && data.canClose !== false) {
        const node = button('corner close', null, cancel)
        node.setAttribute('aria-label', words.close)
        node.append(glyph('xmark'))
        head.append(node)
    }
    parent.append(head)
}

function meter(row) {
    const node = el('div', 'meter')
    node.append(el('span'))
    node.firstChild.style.width = Math.max(0, Math.min(100, row.progress)) + '%'
    if (color(row.colorScheme)) node.style.setProperty('--meter', row.colorScheme)
    return node
}

// Icon, title, description and progress of one row.
function fill(node, row) {
    const icon = symbol(row, true)
    if (icon) node.append(icon)
    const text = el('span', 'row-text')
    if (row.value != null) text.append(el('span', 'row-name', row.title))
    text.append(el('span', 'row-title', row.value ?? row.title))
    if (row.description && view.kind === 'context') text.append(el('span', 'description', row.description))
    if (row.progress != null) text.append(meter(row))
    node.append(text)
}

// Extra facts of a row appear beside the panel while it is aimed at.
function card(panel, node, row) {
    const image = /^https:\/\/cfx-nui-[a-z0-9_-]+\//i.test(row.image || '') && row.image
    if (!image && !row.metadata) return
    const hide = () => panel.querySelector('.card')?.remove()
    const show = () => {
        hide()
        const box = el('aside', 'card')
        if (image) {
            const picture = el('img')
            picture.src = image
            picture.alt = ''
            box.append(picture)
        }
        if (row.metadata) box.append(el('span', null, row.metadata))
        box.style.top = node.offsetTop - node.parentElement.scrollTop + 'px'
        panel.append(box)
    }
    for (const name of ['mouseenter', 'focus']) node.addEventListener(name, show)
    for (const name of ['mouseleave', 'blur']) node.addEventListener(name, hide)
}

function context(panel, data) {
    header(panel, data)
    const search = el('input', 'control search')
    search.type = 'search'
    search.maxLength = 256
    search.placeholder = words.search
    search.setAttribute('aria-label', words.search)
    const list = el('div', 'rows')
    list.tabIndex = 0
    const empty = el('p', 'empty', words.empty)
    const locale = words.language
    const fold = text => text.toLocaleLowerCase(locale).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    const rows = []
    for (const row of Array.isArray(data.rows) ? data.rows : []) {
        const node = button('row', null, () => act('pick', { index: row.index, query: search.value }))
        node.disabled = row.disabled
        node.classList.toggle('muted', !!row.muted)
        fill(node, row)
        if (row.arrow) {
            const arrow = el('span', 'arrow')
            arrow.append(glyph('chevron-right'))
            node.append(arrow)
        }
        card(panel, node, row)
        list.append(node)
        rows.push({ node, index: row.index, key: fold(row.title + ' ' + (row.description || '')) })
    }
    empty.hidden = rows.length > 0
    list.append(empty)
    search.hidden = !data.query && rows.length <= 10 // Short lists keep it behind Ctrl+F and /.
    panel.append(search, list)
    function filter() {
        const query = fold(search.value.trim())
        let count = 0
        for (const item of rows) {
            item.node.hidden = !item.key.includes(query)
            if (!item.node.hidden) count++
        }
        empty.hidden = count !== 0
        list.scrollTop = 0
    }
    if (data.query) {
        search.value = data.query
        filter()
    }
    search.addEventListener('input', () => {
        filter()
        draft(data, () => ({ query: search.value }))
    })
    navigate = event => {
        const key = event.key
        const typing = document.activeElement === search
        if (key === 'Backspace' && !event.repeat && (!typing || !search.value)) {
            back()
            return true
        }
        if ((event.ctrlKey && key.toLowerCase() === 'f') || (!typing && key === '/')) {
            search.hidden = false
            search.focus()
            search.select()
            return true
        }
        if (typing && key === 'Enter') {
            list.querySelector('.row:not(:disabled):not([hidden])')?.click()
            return true
        }
        if (typing && (key === 'Home' || key === 'End')) return false
        return move(event, list, '.row')
    }
    const selected = rows.find(item => item.index === data.selected)
    if (selected && !selected.node.disabled) {
        selected.node.focus({ preventScroll: true })
        selected.node.scrollIntoView({ block: 'nearest' })
    } else (search.hidden ? list : search).focus()
}

function move(event, parent, selector) {
    const nodes = [...parent.querySelectorAll(selector)].filter(node => !node.disabled && !node.hidden)
    const from = nodes.indexOf(document.activeElement)
    const delta = { ArrowDown: 1, ArrowUp: -1, Home: 0, End: 0, PageDown: 6, PageUp: -6 }[event.key]
    if (delta == null) return false
    if (!nodes.length) {
        parent.scrollBy(0, (event.key === 'End' ? 10000 : event.key === 'Home' ? -10000 : delta * 65))
        return true
    }
    let at = from + delta
    if (event.key === 'Home') at = 0
    if (event.key === 'End' || (from < 0 && delta < 0)) at = nodes.length - 1
    if (Math.abs(delta) === 1) at = (at + nodes.length) % nodes.length
    const target = nodes[Math.max(0, Math.min(at, nodes.length - 1))]
    target.focus({ preventScroll: true })
    target.scrollIntoView({ block: 'nearest' })
    return true
}

function emblem(row) {
    const node = el('span', 'emblem'), kind = ddwzOrbit.shapes[iconName(row)]
    const shape = !kind && glyph(iconName(row))
    if (shape) node.append(shape)
    else ddwzOrbit.illustrate(node, kind || 'stars')
    if (color(row.iconColor)) node.style.color = row.iconColor
    return node
}

function radial(panel, data) {
    const orbit = el('div', 'orbit'), items = [], count = data.rows.length
    ddwzOrbit.dial(orbit, count)
    const hub = button('hub', null, back), hint = el('span', 'hub-hint')
    hub.append(el('strong', data.title.length > 10 ? 'long' : '', data.title), hint)
    hint.append(el('kbd', null, 'Esc'), data.back ? words.back : words.close)
    orbit.append(hub)
    for (const [i, row] of data.rows.entries()) {
        const angle = 2 * Math.PI * i / count
        const node = button(row.title.length > 16 ? 'path long' : 'path', null, () => act('pick', { index: row.index }))
        node.append(emblem(row), el('span', 'caption', row.title))
        node.title = row.description || row.title
        node.style.left = 370 + Math.sin(angle) * 227 + 'px'
        node.style.top = 370 - Math.cos(angle) * 227 + 'px'
        node.disabled = row.disabled
        orbit.append(node)
        items.push(node)
    }
    // The whole sector can be picked, including the gap between the artwork and the rim.
    const aimed = event => {
        if (event.target !== orbit) return
        const box = orbit.getBoundingClientRect(), scale = 740 / box.width
        const x = (event.clientX - box.left) * scale - 370, y = (event.clientY - box.top) * scale - 370
        const far = Math.hypot(x, y)
        if (far >= 140 && far <= 328) return items[(Math.round(Math.atan2(x, -y) * count / (2 * Math.PI)) + count) % count]
    }
    orbit.addEventListener('pointermove', event => {
        const target = aimed(event)
        for (const node of items) node.classList.toggle('aim', node === target && !node.disabled)
    })
    orbit.addEventListener('pointerleave', () => items.forEach(node => node.classList.remove('aim')))
    orbit.addEventListener('click', event => aimed(event)?.click())
    panel.append(orbit)
    const page = offset => {
        const index = data.page + offset
        if (index >= 1 && index <= data.pages) act('page', { index })
    }
    if (data.pages > 1) {
        const pages = el('nav', 'pages')
        const prev = button('turn', words.previous, () => page(-1))
        const next = button('turn', words.next, () => page(1))
        prev.disabled = data.page === 1
        next.disabled = data.page === data.pages
        pages.append(prev, el('span', null, data.page + ' / ' + data.pages), next)
        panel.append(pages)
        panel.addEventListener('wheel', event => {
            if (event.deltaY) page(Math.sign(event.deltaY))
        })
    }
    navigate = event => {
        if (event.key === 'Backspace') back()
        else if (['ArrowLeft', 'PageUp'].includes(event.key)) page(-1)
        else if (['ArrowRight', 'PageDown'].includes(event.key)) page(1)
        else if (/^[1-6]$/.test(event.key)) items[Number(event.key) - 1]?.click()
        else return move(event, orbit, '.path')
        return true
    }
    const selected = items[data.rows.findIndex(row => row.index === data.selected)]
    orbit.tabIndex = -1
    ;(selected && !selected.disabled ? selected : orbit).focus()
}

function dialog(panel, data) {
    const opts = data.options || {}
    if (opts.size) panel.dataset.size = opts.size
    panel.classList.toggle('centered', !!opts.centered)
    panel.classList.toggle('overflow', !!opts.overflow)
    header(panel, data)
    const form = el('form', 'dialog')
    form.noValidate = true
    panel.append(form)
    const fields = data.kind === 'input' ? renderFields(form, data.fields, words, el, button, symbol) : null
    if (fields) {
        form.addEventListener('input', () => draft(data, fields.draft))
    } else {
        const message = el('p', 'message', data.text)
        message.tabIndex = 0
        form.append(message)
    }
    const footer = el('footer', 'actions')
    const accept = el('button', 'choose', opts.confirm || words.confirm)
    accept.type = 'submit'
    if (opts.canClose !== false) footer.append(button('choose', opts.cancel || words.cancel, cancel))
    footer.append(accept)
    form.append(footer)
    form.addEventListener('submit', async event => {
        event.preventDefault()
        if (view !== data) return
        const values = fields?.read()
        if (fields && !values) return
        const error = await act('submit', { values })
        if (error && fields) fields.error(error.field, words[error.error] || words.invalid)
    })
    const first = form.querySelector('.control:enabled, .mark:enabled:not([hidden] *)') || footer.firstChild
    first.focus()
}

function svg(tag, attributes, parent) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag)
    for (const key in attributes) node.setAttribute(key, attributes[key])
    parent?.append(node)
    return node
}

// A ring on a square of the given size. Its second circle carries the value.
function ring(size, radius) {
    const node = svg('svg', { width: size, height: size, viewBox: `0 0 ${size} ${size}`, class: 'ring' })
    for (const name of ['rail', 'arc']) svg('circle', { cx: size / 2, cy: size / 2, r: radius, pathLength: 100, class: name }, node)
    return node
}

function progress(panel, data) {
    const label = el('strong', 'progress-label', data.title)
    if (data.circle) {
        const dial = el('div', 'dialled'), amount = el('span', 'percent')
        dial.append(ring(90, 35.5), amount)
        timed(dial, data.duration, data.elapsed)
        panel.classList.add('round')
        panel.append(dial, label)
        const arc = dial.querySelector('.arc')
        const count = () => {
            if (!dial.isConnected) return
            amount.textContent = Math.round(100 - parseFloat(getComputedStyle(arc).strokeDashoffset)) + '%'
            setTimeout(count, 100)
        }
        requestAnimationFrame(count)
        return
    }
    const bar = el('div', 'track')
    bar.append(el('div', 'fill'))
    timed(bar, data.duration, data.elapsed)
    panel.append(label, bar)
}

function skill(panel, data) {
    const box = svg('svg', { width: 500, height: 500, viewBox: '0 0 500 500', class: 'skill-dial' })
    const circle = name => svg('circle', { cx: 250, cy: 250, r: 50, pathLength: 360, class: name }, box)
    circle('rail')
    const area = circle('area')
    area.setAttribute('stroke-dasharray', data.size + ' 360')
    area.setAttribute('transform', `rotate(${data.start - 90} 250 250)`)
    circle('needle')
    timed(box, data.duration, data.elapsed)
    const hit = button('skill-key', data.key.toUpperCase(), () => act('hit', { key: data.key }))
    hit.setAttribute('aria-label', words.hit)
    panel.append(box, hit)
    hit.focus()
    navigate = event => {
        if (event.target === hit && ['Enter', ' '].includes(event.key)) return true
        if (!/^(Key[A-Z]|Digit[0-9])$/.test(event.code)) return false
        act('hit', { key: event.code.slice(-1).toLowerCase() })
        return true
    }
}

function keyboard(panel, data) {
    header(panel,data)
    const list = el('div','rows'), tip = el('p','tip')
    panel.append(tip,list)
    const entries = data.rows.map((row,i) => {
        const node = button('row', null, () => act('pick',{index:i+1}))
        node.disabled = row.disabled
        fill(node,row)
        if (row.value != null) {
            const count = el('span','count')
            count.append(glyph('chevron-left'),row.at + '/' + row.count,glyph('chevron-right'))
            node.append(count)
        }
        if (row.checked != null) {
            const mark = el('span','mark' + (row.checked ? ' on' : ''))
            if (row.checked) mark.append(glyph('check'))
            node.append(mark)
        }
        node.addEventListener('focus',() => { tip.textContent = row.description || '' })
        list.append(node)
        return node
    })
    const selected = entries[data.selected-1]
    if (selected && !selected.disabled) selected.focus()
    else entries.find(n => !n.disabled)?.focus()
    navigate = event => {
        const index = entries.indexOf(document.activeElement)+1
        if (event.key === 'Backspace') act('cancel',{key:event.key})
        else if (index && ['ArrowLeft','ArrowRight'].includes(event.key)) act(event.key==='ArrowLeft'?'left':'right',{index})
        else if (move(event,list,'.row')) {
            const target = entries.indexOf(document.activeElement)+1
            if (target && target !== index) act('select',{index:target})
        } else return false
        return true
    }
}

const corners = { context: 'top-right', menu: 'top-left' }
const screens = { menu: keyboard, context, radial, input: dialog, confirm: dialog, progress, skill }

function display(data) {
    if (!words || !(data.revision > revision)) return
    revision = data.revision
    navigate = null
    pending = false
    view = data.kind ? data : null
    stage.replaceChildren()
    stage.hidden = !view
    if (!view) return
    stage.className = 'stage ' + view.kind
    const panel = el('section', 'panel')
    if (view.kind !== 'progress') {
        panel.setAttribute('role', 'dialog')
        panel.setAttribute('aria-modal', 'true')
        panel.setAttribute('aria-label', view.title || words.skill)
    } else panel.setAttribute('role', 'status')
    stage.dataset.position = typeof data.position === 'string' ? data.position : corners[data.kind] || ''
    stage.append(panel)
    screens[view.kind](panel, data)
    const sent = performance.now()
    const animations = panel.getAnimations({ subtree: true })
    for (const animation of animations) animation.pause()
    post('action', { ticket: data.ticket, revision, op: 'mounted' }).then(reply => {
        if (view !== data) return
        if (!reply.ok) return connect()
        for (const animation of animations) {
            animation.currentTime = Math.max(0, (reply.elapsed || 0) - (data.elapsed || 0) + (performance.now() - sent) / 2)
            animation.play()
        }
    }).catch(() => { if (view === data) connect() })
}

const locations = new Set(['top', 'top-left', 'top-right', 'bottom', 'bottom-left', 'bottom-right',
    'center-left', 'center-right'])
const stacks = new Map()
const cards = new Map()

async function copyText(data) {
    let ok = false
    try {
        await navigator.clipboard.writeText(data.text)
        ok = true
    } catch {
        const area = el('textarea')
        const focus = document.activeElement
        area.value = data.text
        document.body.append(area)
        area.select()
        try { ok = document.execCommand('copy') } catch {}
        area.remove()
        focus?.focus()
    }
    post('clipboard', {ticket: data.ticket, ok}).catch(() => {})
}

// [E] at the start of a hint becomes a key cap.
function showHint(text, opts) {
    hint.hidden = !text
    hint.removeAttribute('style')
    hint.replaceChildren()
    if (!text) return
    hint.dataset.position = opts?.position || 'right-center'
    decorate(hint, opts)
    const match = text.match(/^\s*\[([^\]\n]{1,10})\]\s*(.+)$/)
    const icon = opts && symbol(opts, false)
    if (icon) hint.append(icon)
    if (match) hint.append(el('kbd', match[1].length > 1 ? 'wide' : '', match[1]))
    hint.append(el('span', null, match ? match[2] : text))
}

// A long stack of notices pushes the hint down instead of covering it.
function placeHint() {
    if (hint.hidden || !/-center$/.test(hint.dataset.position) || hint.dataset.position.startsWith('top')) return
    hint.style.marginTop = ''
    const box = hint.getBoundingClientRect()
    let low = box.top
    for (const card of cards.values()) {
        const other = card.getBoundingClientRect()
        if (other.right > box.left && other.left < box.right && other.top < box.bottom) low = Math.max(low, other.bottom + 10)
    }
    if (low > box.top) hint.style.marginTop = (low - box.top) / Number(getComputedStyle(hint).zoom || 1) + 'px'
}

function feedback(data) {
    if (!words) return
    showHint(data.hint, data.options)
    const items = Array.isArray(data.items) ? data.items : []
    const keep = new Set(items.map(item => item.ticket))
    for (const [ticket, node] of cards) {
        if (!keep.has(ticket)) {
            node.remove()
            cards.delete(ticket)
        }
    }
    for (const item of items) {
        if (cards.has(item.ticket)) continue
        const position = locations.has(item.position) ? item.position : 'top-right'
        if (!stacks.has(position)) {
            const stack = el('div', 'stack ' + position)
            notices.append(stack)
            stacks.set(position, stack)
        }
        const card = el('article', 'notice ' + item.type)
        card.setAttribute('aria-label', words[item.type])
        const seal = el('span', 'seal'), custom = item.options && symbol(item.options, false)
        seal.append(custom || el('span', 'device'))
        const text = el('div', 'notice-body')
        if (item.title) text.append(el('strong', 'notice-title', item.title))
        if (item.text) text.append(el('span', 'notice-text', item.text))
        card.append(seal, text)
        decorate(card, item.options)
        if (item.timer) {
            timed(card, item.duration, item.duration - item.remaining)
            seal.append(ring(38, 15.1))
        }
        stacks.get(position).append(card)
        cards.set(item.ticket, card)
    }
    placeHint()
}

function tab(event) {
    const nodes = [...stage.querySelectorAll('button, input, textarea, select, [tabindex="0"]')]
        .filter(node => !node.disabled && node.getClientRects().length)
    const first = nodes[0]
    const last = nodes[nodes.length - 1]
    if (!first) return
    if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
    }
}

document.addEventListener('keydown', event => {
    if (!view || view.kind === 'progress' || event.isComposing) return
    if (event.key === 'Escape') {
        event.preventDefault()
        if (!event.repeat) view.kind === 'radial' ? back() : act('cancel',{key:event.key}) // The hub of a wheel promises a step back.
        return
    }
    if (event.key === 'Tab') return tab(event)
    const typing = event.target.matches('input, textarea, select')
    if (event.repeat && ((!typing && !event.key.startsWith('Arrow')) || event.key === 'Enter' && event.target.tagName !== 'TEXTAREA')) {
        event.preventDefault()
        return
    }
    const shortcut = view.kind === 'radial' && /^[1-6]$/.test(event.key)
    if (shortcut || (event.key === 'Enter' && event.target.tagName !== 'TEXTAREA') ||
        (event.key === ' ' && !typing)) {
        if (performance.now() - lastPress < 230) event.preventDefault()
        lastPress = performance.now()
        if (event.defaultPrevented) return
    }
    if (navigate?.(event)) event.preventDefault()
})

stage.addEventListener('click', event => {
    if (!event.detail || !event.target.closest('button')) return
    const now = performance.now()
    if (now - lastClick < 230) {
        event.preventDefault()
        event.stopPropagation()
    }
    lastClick = now
}, true)

document.addEventListener('contextmenu', event => {
    event.preventDefault()
    if (view?.kind === 'radial' || view?.kind === 'context') back()
})

window.addEventListener('message', event => {
    const { action, data } = event.data || {}
    if (action === 'labels') {
        words = data
        document.documentElement.lang = words.language
        document.title = words.academy
    } else if (action === 'view') display(data)
    else if (action === 'clipboard') copyText(data)
    else if (action === 'feedback') feedback(data)
})

connect()
