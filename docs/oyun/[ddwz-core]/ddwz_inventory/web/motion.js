// Everything that moves. Only transform and opacity change, so the page keeps the frame rate of the game.
const $ = id => document.getElementById(id)
const shell = $('ddwz-inventory'), stage = $('ddwz-stage'), view = $('view'), over = $('over')
const scale = () => Math.min(innerWidth / 1920, innerHeight / 1080)

// A point of the screen on the 1920 by 1080 stage.
const place = (x, y) => [(x - (innerWidth - 1920 * scale()) / 2) / scale(), (y - (innerHeight - 1080 * scale()) / 2) / scale()]

// The middle and the width of an element on the stage, whatever way the browser counts a zoomed page.
function spot(node) {
  const box = stage.getBoundingClientRect(), own = node.getBoundingClientRect(), k = 1920 / box.width
  return { x: (own.left + own.width / 2 - box.left) * k, y: (own.top + own.height / 2 - box.top) * k, size: own.width * k }
}

const pocketAt = (side, slot) => view.querySelector(`[data-side="${side}"] [data-slot="${slot}"]`)
const pictureAt = (side, slot) => {
  const pocket = pocketAt(side, slot)
  return pocket && pocket.querySelector('.prop')
}

// Turns the old page into the new one and touches only what differs, so a drag and every transition survive.
const mark = node => node.nodeType === 1 ? node.nodeName + (node.dataset.key || node.dataset.art || node.getAttribute('src') || '') : '#'
const blank = node => node.nodeType === 3 && /^[ \n\t]*$/.test(node.data)

function morph(from, to) {
  const pool = [...from.childNodes], fresh = [...to.childNodes].filter(node => !blank(node))
  const pairs = fresh.map(node => {
    const index = pool.findIndex(old => old && !blank(old) && mark(old) === mark(node))
    return index < 0 ? undefined : pool.splice(index, 1)[0]
  })
  // The unused ones go first, so nothing that stays has to move and a field keeps the cursor.
  for (const node of pool) node.remove()
  let next = from.firstChild
  fresh.forEach((node, index) => {
    const old = pairs[index]
    if (!old) return from.insertBefore(node, next)
    if (old === next) next = next.nextSibling
    else from.insertBefore(old, next)
    if (old.nodeType === 3) { if (old.data !== node.data) old.data = node.data; return }
    for (const { name, value } of node.attributes) if (old.getAttribute(name) !== value) old.setAttribute(name, value)
    for (const { name } of [...old.attributes]) if (!node.hasAttribute(name)) old.removeAttribute(name)
    morph(old, node)
  })
}

// A drawing is painted once, when it comes to the page.
function ink() {
  const fresh = [...view.querySelectorAll('canvas[data-art]')].filter(node => !node.inked)
  paint({ querySelectorAll: () => fresh })
  for (const node of fresh) node.inked = true
}

const ease = 'cubic-bezier(.2,.8,.3,1)'

// The picture of an item travels from one place to another, then the item itself appears there.
function fly(one, from, target, ms = 190) {
  if (!target) return
  const to = spot(target), body = document.createElement('div')
  body.className = 'flying'
  body.innerHTML = image(one)
  over.append(body)
  // The slot fills when the picture arrives, its number too.
  const pocket = pocketOf(target)
  for (const node of pocket ? pocket.querySelectorAll('.prop, b, .wear') : []) node.animate([{ opacity: 0 }, { opacity: 0 }], ms)
  body.animate([
    { transform: `translate(${from.x}px,${from.y}px) scale(${from.size / 100})` },
    { transform: `translate(${to.x}px,${to.y}px) scale(${to.size / 100})` },
  ], { duration: ms, easing: ease, fill: 'forwards' }).finished.then(() => {
    target.animate([{ transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 120, easing: 'ease-out' })
  }).catch(() => {}).then(() => body.remove())
}

const swell = node => node && node.animate([{ transform: 'scale(.72)', opacity: .2 }, { transform: 'scale(1.1)', opacity: 1, offset: .6 }, { transform: 'none' }], { duration: 240, easing: 'ease-out' })
const shake = node => node && node.animate([0, -7, 6, -4, 2, 0].map(x => ({ transform: `translateX(${x}px)` })), 240)
const enter = (node, x = 0, y = 0, ms = 170) => node && node.animate([{ transform: `translate(${x}px,${y}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: ms, easing: ease })

let leaving
function appear() {
  if (leaving) leaving.cancel()
  leaving = null
  shell.animate([{ opacity: 0 }, { opacity: 1 }], 120)
  enter(view.querySelector('.bag'), -22, 0, 200)
  enter(view.querySelector('.focus-item'), 0, 14, 200)
  enter(view.querySelector('.floor'), 22, 0, 200)
}

function vanish(done) {
  leaving = shell.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 130, fill: 'forwards' })
  leaving.onfinish = () => { const old = leaving; leaving = null; done(); if (old) old.cancel() }
}
