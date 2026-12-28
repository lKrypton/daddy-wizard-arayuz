// Editor controls for any Wizard page: DDWZWidgets.field(...) and DDWZWidgets.table(...).
// Every text comes from the caller. A control reports a value only when it is complete and valid.
const DDWZWidgets = (() => {
    function el(tag, className, text) {
        const node = document.createElement(tag)
        if (className) node.className = className
        if (text != null) node.textContent = text
        return node
    }

    function button(text, run) {
        const node = el('button', 'w-button', text)
        node.type = 'button'
        node.addEventListener('click', run)
        return node
    }

    // The same limits as the setting. The server checks them again.
    function numeric(spec, text) {
        const value = Number(text)
        if (String(text).trim() === '' || !Number.isFinite(value)) return
        if (spec.integer && !Number.isInteger(value)) return
        if (spec.min != null && value < spec.min || spec.max != null && value > spec.max) return
        return value
    }

    function numberInput(spec, report) {
        const node = el('input', 'w-input')
        node.type = 'number'
        node.step = spec.step || (spec.integer ? 1 : 'any')
        if (spec.min != null) node.min = spec.min
        if (spec.max != null) node.max = spec.max
        node.addEventListener('change', () => report(numeric(spec, node.value)))
        return node
    }

    const kinds = {
        switch(spec, report) {
            const node = el('button', 'w-switch')
            node.type = 'button'
            node.setAttribute('role', 'switch')
            const show = value => node.setAttribute('aria-checked', value === true)
            node.addEventListener('click', () => {
                const next = node.getAttribute('aria-checked') !== 'true'
                show(next)
                report(next)
            })
            return { side: node, show }
        },
        number(spec, report) {
            const node = numberInput(spec, report)
            return { side: node, show: value => { node.value = value ?? '' } }
        },
        slider(spec, report) {
            const number = numberInput(spec, value => {
                if (value != null) slider.value = value
                report(value)
            })
            const slider = el('input', 'w-slider')
            Object.assign(slider, { type: 'range', min: spec.min, max: spec.max, step: spec.step || (spec.integer ? 1 : (spec.max - spec.min) / 100) })
            slider.addEventListener('input', () => { number.value = slider.value })
            slider.addEventListener('change', () => report(slider.valueAsNumber))
            return { side: number, body: slider, show: value => { slider.value = number.value = value } }
        },
        text(spec, report) {
            const node = el(spec.long ? 'textarea' : 'input', spec.long ? 'w-area' : 'w-text')
            if (spec.max) node.maxLength = spec.max
            node.spellcheck = false
            node.autocomplete = 'off'
            node.addEventListener('change', () => {
                const short = node.value.trim().length < (spec.min || 0)
                report(short ? undefined : node.value)
            })
            return { [spec.long ? 'body' : 'side']: node, show: value => { node.value = value ?? '' } }
        },
        colour(spec, report) {
            const node = el('input', 'w-input')
            node.type = 'color'
            node.addEventListener('change', () => report(node.value))
            return { side: node, show: value => { node.value = value || '#000000' } }
        },
        select(spec, report) {
            const head = button('', () => toggle(list.hidden)), list = el('div', 'w-options'), search = el('input', 'w-input')
            head.classList.add('w-choice')
            let chosen
            list.hidden = true
            list.setAttribute('role', 'listbox')
            search.placeholder = spec.words.search
            const rows = spec.options.map(option => {
                const row = button(option.label, () => {
                    show(option.value)
                    toggle(false)
                    head.focus()
                    report(option.value)
                })
                row.setAttribute('role', 'option')
                return { row, option }
            })
            function show(value) {
                chosen = value
                head.textContent = spec.options.find(option => option.value === value)?.label ?? '–'
                rows.forEach(item => item.row.setAttribute('aria-selected', item.option.value === value))
            }
            function filter() {
                const text = search.value.toLocaleLowerCase()
                rows.forEach(item => { item.row.hidden = !item.option.label.toLocaleLowerCase().includes(text) })
            }
            function toggle(open) {
                list.hidden = !open
                head.setAttribute('aria-expanded', open)
                if (!open) return
                search.value = ''
                filter()
                if (rows.length > 8) search.focus()
                else (rows.find(item => item.option.value === chosen) || rows[0])?.row.focus()
            }
            search.addEventListener('input', filter)
            list.addEventListener('keydown', event => {
                if (event.key === 'Escape') {
                    event.stopPropagation()
                    toggle(false)
                    return head.focus()
                }
                const way = { ArrowDown: 1, ArrowUp: -1 }[event.key]
                if (!way) return
                event.preventDefault()
                const open = rows.filter(item => !item.row.hidden).map(item => item.row)
                if (open.length) open[(open.indexOf(document.activeElement) + way + open.length) % open.length].focus()
            })
            if (rows.length > 8) list.append(search)
            list.append(...rows.map(item => item.row))
            return { side: head, body: list, show }
        },
        // A list of texts or numbers. spec.item is 'text' or 'number' with its own limits in spec.
        list(spec, report) {
            const box = el('div', 'w-items')
            let values = []
            const send = () => {
                const complete = values.every(value => value != null && value !== '')
                report(complete && values.length >= (spec.minItems || 0) ? [...values] : undefined)
            }
            function draw(focus) {
                const rows = values.map((value, i) => {
                    const row = el('div', 'w-line'), node = el('input', 'w-input')
                    node.type = spec.item === 'number' ? 'number' : 'text'
                    node.value = value ?? ''
                    node.addEventListener('change', () => {
                        values[i] = spec.item === 'number' ? numeric(spec, node.value) : node.value.trim()
                        send()
                    })
                    row.append(node, button(spec.words.remove, () => {
                        values.splice(i, 1)
                        draw()
                        send()
                    }))
                    return row
                })
                const add = button(spec.words.add, () => {
                    values.push(null)
                    draw(values.length - 1)
                })
                add.disabled = values.length >= (spec.maxItems || 64)
                box.replaceChildren(...rows, add)
                if (focus != null) rows[focus].firstChild.focus()
            }
            return { body: box, show: next => { values = [...next || []]; draw() } }
        },
        // A place in the world. spec.pick asks the game and answers with {x, y, z, heading} or nothing.
        point(spec, report) {
            const text = el('span', 'w-unit'), pick = button(spec.words.pick, async () => {
                pick.disabled = true
                const value = await spec.pick().catch(() => null)
                pick.disabled = false
                if (!value) return
                show(value)
                report(value)
            }), side = el('div', 'w-line')
            const show = value => {
                text.textContent = value ? ['x', 'y', 'z'].map(key => value[key].toFixed(2)).join('  ') : '–'
            }
            side.append(text, pick)
            return { side, show }
        }
    }

    // spec: kind, label, note, unit, value, words {invalid, search, add, remove, pick} and the limits of the kind.
    function field(spec, change) {
        spec = { ...spec, words: spec.words || {} }
        const node = el('div', 'w-field'), head = el('div', 'w-head'), problem = el('div', 'w-problem')
        problem.setAttribute('role', 'alert')
        node.classList.add('w-kind-' + spec.kind)
        let value = spec.value
        const control = kinds[spec.kind](spec, next => {
            error(next === undefined ? spec.words.invalid : '')
            if (next === undefined) return
            value = next
            change?.(next)
        })
        function error(text) { node.classList.toggle('w-invalid', !!text); problem.textContent = text || '' }
        const side = el('div', 'w-line')
        if (control.side) side.append(control.side)
        if (spec.unit) side.append(el('span', 'w-unit', spec.unit))
        head.append(el('span', 'w-label', spec.label), side)
        node.append(head, el('div', 'w-note', spec.note || ''))
        if (control.body) node.append(control.body)
        node.append(problem)
        node.querySelectorAll('input, textarea, .w-switch').forEach(input => input.setAttribute('aria-label', spec.label))
        control.show(value)
        return {
            node, error,
            get: () => value,
            set(next) { value = next; error(); control.show(next) },
            disable(off) { node.querySelectorAll('button, input, textarea').forEach(input => { input.disabled = off }) }
        }
    }

    // spec: columns [{key, label, format}], rows, id (the key of a row), words {empty, more}, page (rows per step).
    function table(spec, pick) {
        const step = spec.page || 100, node = el('div', 'w-grid'), grid = el('table', 'w-table'), head = el('tr'), body = el('tbody')
        const empty = el('p', 'w-empty', spec.words.empty), more = button(spec.words.more, () => { shown += step; draw() })
        let rows = spec.rows || [], shown = step, order, down = false, query = '', selected
        const text = (row, column) => column.format ? column.format(row[column.key], row) : String(row[column.key] ?? '')
        spec.columns.forEach(column => {
            const cell = el('th')
            cell.setAttribute('aria-sort', 'none')
            cell.append(button(column.label, () => {
                down = order === column && !down
                order = column
                for (const th of head.children) th.setAttribute('aria-sort', th !== cell ? 'none' : down ? 'descending' : 'ascending')
                draw()
            }))
            head.append(cell)
        })
        function compare(a, b) {
            const x = a[order.key], y = b[order.key]
            const way = typeof x === 'number' && typeof y === 'number' ? x - y : text(a, order).localeCompare(text(b, order))
            return down ? -way : way
        }
        function choose(row) {
            selected = row[spec.id]
            for (const line of body.children) line.setAttribute('aria-selected', line.dataset.id === String(selected))
            pick?.(row)
        }
        function draw() {
            let list = rows
            if (query) list = list.filter(row => spec.columns.some(column => text(row, column).toLocaleLowerCase().includes(query)))
            if (order) list = [...list].sort(compare)
            body.replaceChildren(...list.slice(0, shown).map(row => {
                const line = el('tr')
                line.tabIndex = 0
                line.dataset.id = row[spec.id]
                line.setAttribute('aria-selected', row[spec.id] === selected)
                line.append(...spec.columns.map(column => el('td', null, text(row, column))))
                line.addEventListener('click', () => choose(row))
                line.addEventListener('keydown', event => { if (event.key === 'Enter') choose(row) })
                return line
            }))
            empty.hidden = list.length > 0
            more.hidden = list.length <= shown
        }
        body.addEventListener('keydown', event => {
            const next = { ArrowDown: 'nextElementSibling', ArrowUp: 'previousElementSibling' }[event.key]
            if (!next) return
            event.preventDefault()
            document.activeElement[next]?.focus()
        })
        const top = el('thead')
        top.append(head)
        grid.append(top, body)
        node.append(grid, empty, more)
        draw()
        return {
            node,
            set(next) { rows = next; draw() },
            filter(value) { query = value.toLocaleLowerCase().trim(); shown = step; draw() },
            select(id) { selected = id; draw() }
        }
    }

    return { field, table }
})()
