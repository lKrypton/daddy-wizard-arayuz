// The canvas uses pen coordinates, 16 units to the rem at the default size.
const byId = id => document.getElementById(id)
const root = byId('target'), motion = byId('motion'), list = byId('list')
const rows = byId('rows'), panel = byId('panel')
const ctx = byId('pupil').getContext('2d')
let ink, white, silver, soft, slate, gold
function readPalette() {
    const palette = getComputedStyle(document.documentElement)
    const token = name => palette.getPropertyValue('--' + name).trim()
    // Neutral first frame if the NUI stylesheet is still in flight.
    ink = token('ui-base') || '#16181d'
    white = token('ui-ink') || '#f4f5f7'
    silver = token('ui-mark') || '#ced6e6'
    soft = token('ui-soft') || '#b3b7c0'
    slate = token('ui-active') || '#363b46'
    gold = token('ddwz-gold') || white
}
const tau = Math.PI * 2
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
ctx.setTransform(3, 0, 0, 3, 204, 150)
ctx.lineCap = 'round'

function pen(shape, fill, stroke, width = 1) {
    const path = typeof shape === 'string' ? new Path2D(shape) : shape
    if (fill) { ctx.fillStyle = fill; ctx.fill(path) }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(path) }
    return path
}
function circle(x, y, r, fill, stroke, width) {
    const path = new Path2D()
    path.arc(x, y, r, 0, tau)
    pen(path, fill, stroke, width)
}
function star(x, y, r, color) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(r, r)
    pen('M0 -1 Q.08 -.12 .8 0 Q.1 .1 0 1 Q-.13 .1 -.8 0 Q-.1 -.1 0 -1', color)
    ctx.restore()
}
function ticks(count, inner, outer, color, width, irregular = 0) {
    ctx.save()
    for (let i = 0; i < count; i++) {
        const depth = irregular * Math.sin(i * 71)
        pen(`M0 ${inner + depth} L${depth * .35} ${outer - depth * .4}`, null, color, width)
        ctx.rotate(tau / count)
    }
    ctx.restore()
}
function ring(x, y, progress) {
    if (progress <= 0) return
    const arc = new Path2D()
    arc.arc(x, y, 17, -tau / 4, tau * (progress - .25))
    circle(x, y, 17, null, ink, 6.4)
    circle(x, y, 17, null, slate, 3.6)
    pen(arc, null, gold, 3.6)
}
const svgNS = 'http://www.w3.org/2000/svg'

// Two tapered cuts of ink share a single seam when the lids meet.
function draw(top, bottom, x, y, pupil, progress) {
    ctx.clearRect(-68, -50, 136, 100)
    ctx.save()
    ctx.scale(.91, .97)
    const h = 8 - top * 37, l = 8 + bottom * 17
    const upper = `M-51 2 C-24 ${h - 4} 10 ${h + 1} 51 -2`
    const lower = `C10 ${l + 1} -24 ${l - 4} -51 2`
    const slit = pen(upper + lower, '#0b0e14', ink, 4.5)
    ctx.save()
    ctx.clip(slit)
    const cx = x * 25, cy = y * 11
    ctx.translate(cx, cy)
    ctx.scale(1 - .16 * Math.abs(x), 1)
    const iris = 1 - .19 * s.focus
    ctx.scale(iris, iris)
    circle(0, 0, 20, ink, soft, .9)
    circle(0, 0, 17.7, silver, white, 1.1)
    ticks(76, 10.8, 16.5, slate, .68, 2)
    ticks(31, 10, 14.5, ink, .74, 1.3)
    pen('M-17 0 A17 17 0 0 1 17 0 Q0 -8 -17 0', 'rgba(10,12,17,.55)')
    ctx.save()
    ctx.translate(x * 2.6, y * 2)
    circle(0, 0, pupil + 1, ink, white, .55)
    circle(0, 0, pupil, '#07090d')
    star(-4 - x * 4, -3 * top - y * 2, 5.4, white)
    circle(2 - x * 4, -6 * top - y * 2, 1.4, white)
    circle(6, 5, .9, silver)
    ctx.restore()
    ring(0, 0, progress)
    ctx.restore()

    // Brush pressure is heaviest just inside the outer corner.
    pen(upper + ` Q56 -1 61 -8 Q56 1 49 1 C11 ${h + 6} -24 ${h} -54 4Z`, white)
    pen(`M51 -2 ${lower} Q-35 ${l * .73} -8 ${l * .75 + 1} Q22 ${l * .85 + 3} 51 -2`, silver)
    pen(upper, null, white, 1.25)
    pen(`M51 -2 ${lower}`, null, white, 1.45)
    const open = clamp(top + bottom, 0, 1)
    ctx.save()
    ctx.globalAlpha = open * (1 - .9 * s.focus)
    pen(`M-45 ${h * .38 - 1} Q-12 ${h * 1.35 - 7} 29 ${h * .68 - 2}
        Q-10 ${h * 1.25 - 5} -45 ${h * .38 - 1}`, white)
    pen(`M-25 ${l * .64 + 3} Q-3 ${l + 4} 24 ${l * .64 + 4} Q0 ${l + 7} -25 ${l * .64 + 3}`, soft)
    star(0, l * .83 + 9, 4.8, white)
    circle(8, l * .83 + 8, .85, white)
    circle(-8, l * .83 + 8, .85, white)
    pen('M-50 3 Q-57 1 -61 -5 Q-53 0 -47 0Z', white)
    ctx.restore()
    ctx.restore()
}

// The orbit goes behind the keys. Recompute it only when the rows change.
function arc() {
    const nodes = [...rows.children]
    if (!nodes.length) return
    const left = motion.dataset.dock === 'left'
    const em = parseFloat(getComputedStyle(rows).fontSize)
    const middle = rows.offsetHeight / 2
    const keys = nodes.map(node => {
        const key = node.firstElementChild
        return [node.offsetLeft + key.offsetLeft + key.offsetWidth / 2,
            node.offsetTop + key.offsetTop + key.offsetHeight / 2]
    })
    const curve = (left ? -1 : 1) * em * 1.24
    const bend = y => curve * (1 - ((y - middle) / Math.max(2.5 * em, middle)) ** 2)
    nodes.forEach((node, i) => {
        node.style.transform = `translateX(${bend(keys[i][1])}px)`
    })
    const rail = byId('rail')
    shade()
    rail.setAttribute('width', rows.offsetWidth)
    rail.setAttribute('height', rows.offsetHeight)
    rail.style.top = rows.offsetTop + 'px'
    const [x, start] = keys[0], end = keys[keys.length - 1][1]
    const control = 2 * bend((start + end) / 2) - (bend(start) + bend(end)) / 2
    rail.firstElementChild.setAttribute('d', `M${x + bend(start)} ${start} Q${x + control} ${(start + end) / 2} ${x + bend(end)} ${end}`)
}
const reasons = document.createElement('div')
reasons.id = 'reasons'
list.append(reasons)
const wash = document.createElement('canvas')
wash.id = 'wash'
wash.setAttribute('aria-hidden', 'true')
list.prepend(wash)
const rail = sign(list, '')
rail.id = 'rail'
rail.setAttribute('class', 'orbit')
rail.removeAttribute('viewBox')
rail.firstElementChild.setAttribute('stroke-width', '.85')
rail.firstElementChild.setAttribute('opacity', '.62')
list.prepend(rail)

// Decorative marks are attached after the game's renderer has produced the text.
function sign(host, d) {
    const svg = document.createElementNS(svgNS, 'svg')
    svg.setAttribute('class', 'sign')
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.setAttribute('aria-hidden', 'true')
    const path = document.createElementNS(svgNS, 'path')
    path.setAttribute('d', d)
    path.setAttribute('fill', 'none')
    path.setAttribute('stroke', 'currentColor')
    path.setAttribute('stroke-width', '1.65')
    path.setAttribute('stroke-linecap', 'round')
    svg.append(path)
    if (host.id === 'back') host.prepend(svg)
    else host.append(svg)
    return svg
}
function decorate() {
    const back = byId('back')
    if (!back.querySelector('svg')) {
        sign(back, back.dataset.button === 'right'
            ? 'M5 9a7 7 0 1 1 14 0v6a7 7 0 1 1-14 0ZM12 2v9h7M15 5v4m2-3v3'
            : 'M2 12l7-8h13v16H9ZM12 9l6 6m0-6-6 6')
    }
    if (rows.querySelector('.copy')) return
    reasons.replaceChildren()
    for (const row of rows.children) {
        const locked = row.classList.contains('locked')
        const copy = document.createElement('div'), line = document.createElement('div')
        copy.className = 'copy'
        line.className = 'line'
        line.append(row.querySelector('.name'))
        copy.append(line)
        if (locked) {
            const reason = row.querySelector('.why')
            reason.dataset.index = row.dataset.index
            reasons.append(reason)
            sign(line, 'M7 10V7a5 5 0 0 1 10 0v3M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2ZM12 14v3')
        }
        if (row.querySelector('.after')) line.append(row.querySelector('.after'))
        if (row.classList.contains('menu')) sign(line, 'M9 5l7 7-7 7')
        row.append(copy)
    }
}
// All explanations share one baseline below the rows, outside the list's flow.
function explain() {
    const marked = rows.querySelector('.on')
    for (const reason of reasons.children) {
        reason.classList.toggle('current', reason.dataset.index === marked?.dataset.index)
    }
}
new MutationObserver(() => {
    explain()
    shade()
}).observe(rows, { subtree: true, attributes: true, attributeFilter: ['class'] })

// Soft ink follows the key arc. A low-resolution alpha field smooths the
// falloff without a CSS filter or an opaque panel behind the selection.
function shade() {
    if (list.hidden || root.hidden) return
    const em = parseFloat(getComputedStyle(rows).fontSize)
    const tail = reasons.querySelector('.current')?.offsetHeight || 0
    const w = list.offsetWidth / em, h = (list.offsetHeight + tail) / em
    const left = motion.dataset.dock === 'left'
    const mid = rows.offsetHeight / (2 * em)
    const centre = rows.offsetTop / em + mid
    const pad = 1.5
    wash.width = Math.ceil((w + 2 * pad) * 5)
    wash.height = Math.ceil((h + 2 * pad) * 5)
    wash.style.width = w + 2 * pad + 'em'
    wash.style.height = h + 2 * pad + 'em'
    wash.style.left = wash.style.top = -pad + 'em'
    const c = wash.getContext('2d')
    const image = c.createImageData(wash.width, wash.height)
    for (let j = 0; j < wash.height; j++) {
        const y = j / 5 - pad
        const bend = Math.exp(-1.7 * ((y - centre) / Math.max(mid, 2.5)) ** 2)
        const dy = Math.max(0, 1.75 - y, y - h + 1.75)
        for (let i = 0; i < wash.width; i++) {
            const x = (left ? wash.width - i : i) / 5 - pad
            const dx = Math.max(0, 2.6 + bend - x, x - w + 3.4 - .5 * bend)
            const t = Math.max(0, 1 - (dx * dx / 19 + dy * dy / 10.5) ** .69)
            const k = (j * wash.width + i) * 4
            image.data[k] = 9
            image.data[k + 1] = 14
            image.data[k + 2] = 19
            image.data[k + 3] = 202 * t * t * (3 - 2 * t)
        }
    }
    c.putImageData(image, 0, 0)
}
// Give long labels all available space first. Only unusually wide glyphs
// or large player scales need a smaller display size to fit two lines.
function fitNames() {
    const names = [...rows.querySelectorAll('.name')]
    for (const name of names) name.style.removeProperty('font-size')
    const em = parseFloat(getComputedStyle(rows).fontSize)
    // In a narrow corner use extra horizontal space before going below 11px.
    const tooLong = name => name.offsetHeight > 2 * parseFloat(getComputedStyle(name).lineHeight) + 1
    if (list.classList.contains('approaching') && names.some(tooLong)) {
        for (const name of names) name.style.fontSize = 11 / em + 'em'
        if (names.some(tooLong)) list.classList.add('roomy')
        for (const name of names) name.style.removeProperty('font-size')
    }
    for (const name of names) {
        const font = getComputedStyle(name)
        let size = parseFloat(font.fontSize)
        while (size > 11 && name.offsetHeight > 2 * parseFloat(font.lineHeight) + 1) {
            size = Math.max(11, size - .75)
            name.style.fontSize = size / em + 'em'
        }
    }
}
let limits, size
function layout() {
    if (root.hidden) return
    decorate()
    explain()
    const screen = innerHeight - (panel?.offsetHeight || 0)
    list.classList.remove('roomy')
    list.style.removeProperty('--fit')
    fitNames()
    const room = screen - 32
    let fit = 1
    while (list.offsetHeight + reasons.offsetHeight > room && fit > .45) {
        fit -= .05
        list.style.setProperty('--fit', fit)
        fitNames()
    }
    const em = parseFloat(getComputedStyle(motion).fontSize)
    const half = list.offsetHeight / 2
    limits = {
        top: Math.max(2.92 * em, half) + 12,
        bottom: screen - Math.max(2.92 * em, half + reasons.offsetHeight) - 12,
        edge: 3.92 * em,
        reach: list.offsetWidth + 4.2 * em + 12
    }
    place()
    if (!list.hidden) arc()
    wake()
}

function place(spring) {
    const { top, bottom, edge } = limits
    const y = clamp(s.y * innerHeight, top, bottom)
    const position = 2 * s.x - 1
    let side = motion.dataset.dock || 'right'
    if (position > .36) side = 'left'
    if (position < .24) side = 'right'
    // Leave room up to the switching point even for a full-length name.
    const narrow = side === 'right' && position > .04
    if (list.classList.contains('approaching') !== narrow) {
        list.classList.toggle('approaching', narrow)
        queueMicrotask(layout)
    }
    if (motion.dataset.dock !== side) {
        const change = motion.dataset.dock && !list.hidden
        motion.dataset.dock = side
        if (change) {
            arc()
            if (!reduce.matches) {
                const shift = side === 'left' ? '.65em' : '-.65em'
                list.animate([
                    { opacity: 0, transform: `translate(${shift}, -50%)` },
                    { opacity: 1, transform: 'translate(0, -50%)' }
                ], { duration: 155, easing: 'ease-out' })
            }
        }
    }
    // Clamp the complete menu, then ease out of the clamp on a side change.
    const excess = (s.x - 1) * innerWidth + limits.reach
    if (side === 'right' && excess > 0 && !list.hidden) {
        s.offset = excess
        speed.offset = 0
    } else if (spring) spring('offset', 0, 32, 1, .05)
    const x = clamp(s.x * innerWidth - s.offset, edge, innerWidth - edge)
    motion.style.transform = `translate3d(${x}px,${y}px,0)`
    return { x: x / innerWidth, y: y / innerHeight }
}
// Each coordinate settles independently. Stationary inputs never keep a frame alive.
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const s = { x: .5, y: .5, u: 0, v: 0, top: 0, bottom: 0, pupil: 8, fill: 0, focus: 0, offset: 0 }
const speed = Object.fromEntries(Object.keys(s).map(key => [key, 0]))
const read = name => parseFloat(root.style.getPropertyValue('--' + name)) || 0
const poses = {
    idle: [.48, .54, 10], search: [.74, .83, 9.4], found: [1.25, 1.13, 11.2],
    options: [1, 1, 7.8], locked: [.34, .56, 6.5], interact: [.62, .69, 5.9],
    closing: [0, 0, 7]
}
let state = 'closed', holding = false, started, duration, last, frame, timer
let blink = 0, nextBlink, nextDrift, driftX = 0, driftY = 0
let jump = 0, no = 0, act = 0, gazeX = 0, gazeY = 0
function wake() {
    if (frame || root.hidden) return
    clearTimeout(timer)
    last = performance.now() - 8
    frame = requestAnimationFrame(paint)
}
function sync() {
    const now = performance.now()
    const next = root.dataset.state, down = root.classList.contains('holding')
    if (next === 'closed') {
        cancelAnimationFrame(frame)
        clearTimeout(timer)
        state = next
        frame = blink = act = no = jump = s.fill = s.focus = s.offset = 0
        holding = false
        for (const key in speed) speed[key] = 0
        s.top = s.bottom = s.u = s.v = 0
        s.x = s.y = .5
        return
    }
    const x = read('gaze-x'), y = read('gaze-y')
    const changed = next !== state
    if (state === 'closed') {
        readPalette()
        nextBlink = now + 4800 + Math.random() * 5300
    }
    if (changed) {
        blink = 0
        if (next === 'idle') {
            driftX = driftY = 0
            nextDrift = now + 900
        }
    }
    if (size !== read('scale') || state === 'closed') {
        size = read('scale')
        layout()
    }
    if (Math.hypot(x - gazeX, y - gazeY) > .24) jump = now
    if (down && !holding) {
        started = now
        duration = Math.max(1, read('hold-ms'))
        s.fill = 0
    }
    if (changed || down !== holding || x !== gazeX || y !== gazeY ||
        s.x !== read('eye-x') || s.y !== read('eye-y')) wake()
    state = next
    holding = down
    gazeX = x
    gazeY = y
}
function paint(now) {
    frame = 0
    if (root.hidden) return
    let moving = false
    const dt = clamp((now - last) / 1000, .001, .05)
    last = now
    // Semi-implicit integration in short steps also handles low frame rates.
    function spring(key, goal, rate, damping = .88, epsilon = .002) {
        let value = s[key], v = speed[key]
        const steps = Math.ceil(dt * 240), step = dt / steps
        for (let i = 0; i < steps; i++) {
            v += (rate * rate * (goal - value) - 2 * damping * rate * v) * step
            value += step * v
        }
        if ((reduce.matches && key !== 'fill') ||
            (Math.abs(value - goal) < epsilon && Math.abs(v) < rate * epsilon)) {
            s[key] = goal
            speed[key] = 0
        } else {
            s[key] = value
            speed[key] = v
            moving = true
        }
    }
    const rest = ['idle', 'search', 'options', 'locked'].includes(state) && !reduce.matches
    if (rest && now >= nextBlink) {
        blink = now
        nextBlink = now + 5600 + Math.random() * 6200
    }
    if (rest && state === 'idle' && now >= nextDrift) {
        driftX = Math.random() * .74 - .37
        driftY = Math.random() * .34 - .1
        nextDrift = now + 1700 + Math.random() * 1900
    }
    spring('x', read('eye-x'), 25, .96, .00004)
    spring('y', read('eye-y'), 25, .96, .00004)
    const visible = place(spring)
    const flick = jump && now - jump < 105
    const shake = no && clamp((now - no) / 260, 0, 1)
    const deny = !reduce.matches && shake < 1 ? Math.sin(shake * tau * 2) * (1 - shake) : 0
    const idle = state === 'idle' && !reduce.matches
    const aim = axis => clamp((read('eye-' + axis) - visible[axis]) * 3.5, -.78, .78)
    spring('u', clamp((idle ? driftX : gazeX) + aim('x'), -1, 1), idle ? 8 : flick ? 63 : 34, flick ? .62 : .88)
    spring('v', clamp((idle ? driftY : gazeY) + aim('y'), -1, 1), idle ? 7 : flick ? 57 : 31, flick ? .7 : .9)
    let [upper, lower, radius] = poses[state]
    // Bring the whole iris into the aperture, with the track inside its rim.
    spring('focus', state === 'interact' ? 1 : 0, 47, 1)
    if (holding) {
        upper = 1.06
        lower = 1.17
    }
    if (act && now - act < 130 && state === 'interact') {
        upper = .24
        lower = .32
        radius = 4
    }
    if (state === 'found' && now - jump > 80) radius = 6
    const shut = state === 'closing' || (blink && now - blink < 86)
    const travel = 1 - .8 * s.focus
    const follow = s.v * .21 * travel
    spring('top', shut ? 0 : upper - follow - Math.abs(deny) * .18, shut ? 79 : 39)
    spring('bottom', shut ? 0 : lower + follow, shut ? 62 : 29)
    spring('pupil', radius, 42, .78, .01)

    if (holding) {
        s.fill = clamp((now - started) / duration, 0, 1)
        speed.fill = 0
        if (s.fill < 1) moving = true
    } else if (state === 'interact' && act && now - act < 130) {
        s.fill = 1
    } else spring('fill', 0, 48)
    const squint = reduce.matches && no && shake < 1 ? .5 : 1
    const vertical = s.v * (1 - .4 * Math.abs(s.u)) + .24 * Math.max(0, 1 - s.top)
    draw(s.top * squint, s.bottom, s.u * travel + deny * .52, vertical * travel, s.pupil, s.fill)
    byId('eye').style.opacity = state === 'closing' ? String(clamp((s.top + s.bottom) * 1.6, 0, 1)) : '1'
    if (squint < 1 && !moving) {
        timer = setTimeout(wake, 260 - (now - no))
    } else if (moving || (no && shake < 1) || (rest && blink && now - blink < 100)) {
        frame = requestAnimationFrame(paint)
    } else if (rest) {
        const alarm = state === 'idle' ? Math.min(nextBlink, nextDrift) : nextBlink
        timer = setTimeout(wake, Math.max(1, alarm - now))
    }
}
root.addEventListener('target', () => {
    jump = performance.now()
    no = act = 0
    if (!reduce.matches) {
        speed.pupil = 72
        speed.top = 9
    }
    layout()
    wake()
})
root.addEventListener('refuse', () => { no = performance.now(); wake() })
root.addEventListener('act', () => { act = performance.now(); wake() })
new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['class', 'style', 'data-state', 'data-side'] })
new MutationObserver(layout).observe(rows, { childList: true })
const resized = new ResizeObserver(layout)
resized.observe(list)
if (panel) resized.observe(panel)
addEventListener('resize', layout)
reduce.addEventListener('change', wake)
byId('kit').addEventListener('load', () => {
    readPalette()
    layout()
    wake()
}, { once: true })
readPalette()
document.fonts.ready.then(layout)
document.fonts.addEventListener('loadingdone', layout)

