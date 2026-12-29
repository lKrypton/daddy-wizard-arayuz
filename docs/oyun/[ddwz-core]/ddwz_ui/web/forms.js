function choiceGroup(box, field, id, words, el, button) {
    const multi = field.type === 'multi-select'
    const options = Array.isArray(field.options) ? field.options : []
    const defaults = (field.draft ?? field.default).split(',')
    const group = el('div', 'choices')
    group.setAttribute('role', multi ? 'group' : 'radiogroup')
    group.setAttribute('aria-labelledby', id + '-label')
    let search
    const entries = []
    const summary = button('control selection', '', () => toggle(group.hidden))
    const toggle = open => {
        group.hidden = !open
        if (search) search.hidden = !open
        summary.setAttribute('aria-expanded', open)
        if (open) (search || visible()[0]?.node)?.focus()
        else summary.focus()
    }
    const update = () => {
        const labels = entries.filter(item => item.node.checked).map(item => item.label)
        summary.textContent = labels.join(', ') || field.placeholder || words.select
    }
    if (field.searchable) {
        search = el('input', 'control filter')
        search.type = 'search'
        search.placeholder = words.search
        search.setAttribute('aria-label', words.search + ' · ' + field.label)
        search.disabled = field.disabled
    }
    const bar = el('div', 'choice-head')
    bar.append(summary)
    if (field.clearable && !field.disabled) {
        bar.append(button('quiet clear', words.clear, () => {
            for (const entry of entries) {
                if (!entry.node.disabled) entry.node.checked = false
            }
            update()
            box.dispatchEvent(new Event('input', { bubbles: true }))
        }))
    }
    box.append(bar)
    if (search) box.append(search)
    box.append(group)
    for (const [i, option] of options.entries()) {
        const row = el('label', 'choice')
        const node = el('input', 'mark')
        node.type = multi ? 'checkbox' : 'radio'
        node.name = id
        node.value = String(i + 1)
        node.checked = defaults.includes(node.value)
        node.disabled = field.disabled || option.disabled
        node.addEventListener('change', update)
        row.addEventListener('click', event => { if (!multi && event.detail) toggle(false) }) // A mouse pick closes the list.
        row.append(node, el('span', 'choice-text', option.label))
        group.append(row)
        entries.push({ row, node, label: option.label })
    }
    group.hidden = true
    if (search) search.hidden = true
    summary.disabled = field.disabled
    summary.setAttribute('aria-expanded', false)
    summary.setAttribute('aria-labelledby', id + '-label')
    update()
    const empty = el('span', 'empty', words.empty)
    empty.hidden = entries.length > 0
    group.append(empty)
    const visible = () => entries.filter(entry => !entry.row.hidden && !entry.node.disabled)
    if (search) {
        search.addEventListener('input', () => {
            const query = search.value.toLocaleLowerCase(words.language).trim()
            let count = 0
            for (const entry of entries) {
                entry.row.hidden = !entry.label.toLocaleLowerCase(words.language).includes(query)
                if (!entry.row.hidden) count++
            }
            empty.hidden = count > 0
            group.scrollTop = 0
        })
        search.addEventListener('keydown', event => {
            if (event.key !== 'Enter' && event.key !== 'ArrowDown') return
            event.preventDefault()
            const first = visible()[0]?.node
            if (event.key === 'Enter') {
                first?.click()
                if (!multi) toggle(false)
            }
            else first?.focus()
        })
    }
    box.addEventListener('keydown', event => { // The first Esc closes the open list, the next one the form.
        if (event.key !== 'Escape' || group.hidden) return
        event.preventDefault()
        event.stopPropagation()
        toggle(false)
    })
    group.addEventListener('keydown', event => {
        if (event.key === 'Enter') {
            event.preventDefault()
            event.target.click()
            if (!multi) toggle(false)
            return
        }
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
        event.preventDefault()
        const items = visible()
        if (!items.length) return
        const i = items.findIndex(entry => entry.node === event.target)
        const next = items[(items.length + i + (event.key === 'ArrowDown' ? 1 : -1)) % items.length].node
        next.focus()
        if (!multi) next.click()
    })
    return () => entries.filter(entry => entry.node.checked).map(entry => entry.node.value).join(',')
}

function resizeArea(node, field) {
    const fit = () => {
        const style = getComputedStyle(node)
        const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom)
        const line = parseFloat(style.lineHeight)
        const max = line * field.maxLines + padding
        node.style.height = 'auto'
        node.style.height = Math.min(max, Math.max(node.scrollHeight, line * field.lines + padding)) + 'px'
    }
    node.addEventListener('input', fit)
    requestAnimationFrame(fit)
}

function scalar(box, field, id, words, el, button, symbol) {
    if (field.type === 'date-range') {
        const defaults = (field.draft ?? field.default ?? '').split('|')
        const pair = [words.from, words.until].map((label, index) => {
            const date = el('input', 'control')
            date.type = 'date'
            date.id = index ? id + '-end' : id
            date.disabled = field.disabled
            date.setAttribute('aria-label', field.label + ' ' + label)
            date.min = field.min || ''
            date.max = field.max || ''
            date.value = defaults[index] || ''
            box.append(date)
            return date
        })
        return () => pair.every(n => !n.value && !n.validity.badInput) ? '' :
            pair.some(n => !n.value || n.validity.badInput) ? null : pair.map(n => n.value).join('|')
    }
    const long = field.type === 'textarea'
    const node = el(long ? 'textarea' : 'input', 'control')
    node.id = id
    node.disabled = field.disabled
    node.required = field.required
    node.autocomplete = 'off'
    node.spellcheck = false
    node.placeholder = field.placeholder || ''
    if (long) {
        node.rows = field.lines
    } else if (field.type === 'input') {
        node.type = field.password ? 'password' : 'text'
    } else {
        node.type = field.type === 'slider' ? 'range' : field.type
    }
    if (field.type === 'checkbox') {
        node.className = 'mark'
        node.checked = (field.draft ?? field.default) === '1'
        box.prepend(node)
        return () => node.checked ? '1' : '0'
    }
    for (const key of ['min', 'max', 'step']) {
        if (field[key] != null) node[key] = String(field[key])
    }
    if (field.type === 'number' && field.step == null) node.step = 'any'
    if (field.type === 'color' && field.alpha) {
        const value = field.draft ?? field.default
        node.value = value.slice(0,7)
        const opacity = el('input','control')
        opacity.type = 'range'
        opacity.min = '0'
        opacity.max = '255'
        opacity.value = String(parseInt(value.slice(7),16))
        opacity.disabled = field.disabled
        opacity.setAttribute('aria-label', words.opacity)
        const amount = el('output','amount')
        const refresh = () => { amount.textContent = words.opacity + ' ' + Math.round(opacity.valueAsNumber*100/255) + '%' }
        opacity.addEventListener('input',refresh)
        refresh()
        box.append(node,opacity,amount)
        return () => node.value + opacity.valueAsNumber.toString(16).padStart(2,'0')
    }
    node.value = field.draft ?? field.default ?? ''
    const icon = symbol(field, false)
    const shell = el('div', icon ? 'entry marked' : 'entry')
    if (icon) shell.append(icon)
    shell.append(node)
    box.append(shell)
    if (long && field.autosize) resizeArea(node, field)
    if (field.password && !field.disabled) {
        const reveal = button('quiet reveal', words.reveal, () => {
            const show = node.type === 'password'
            node.type = show ? 'text' : 'password'
            reveal.textContent = show ? words.hide : words.reveal
            node.focus()
        })
        box.append(reveal)
    }
    if (field.type === 'slider') {
        const amount = el('output', 'amount', node.value)
        node.addEventListener('input', () => { amount.textContent = node.value })
        box.append(amount)
    }
    return () => field.disabled ? '' : node.validity.badInput ? null : node.value
}

export function renderFields(form, fields, words, el, button, symbol) {
    const body = el('div', 'fields')
    form.append(body)
    const rows = fields.map((field, index) => {
        const id = 'field-' + index
        const box = el('div', 'field ' + field.type)
        const choices = field.type === 'select' || field.type === 'multi-select'
        const label = el(choices ? 'span' : 'label', 'field-label', field.label)
        label.id = id + '-label'
        if (!choices) label.htmlFor = id
        if (field.required) label.append(el('span', 'required', ' *'))
        box.append(label)
        if (field.description) box.append(el('span', 'description', field.description))
        const read = choices ? choiceGroup(box, field, id, words, el, button)
            : scalar(box, field, id, words, el, button, symbol)
        const problem = el('span', 'problem')
        problem.setAttribute('role', 'alert')
        box.append(problem)
        body.append(box)
        const clear = () => {
            problem.textContent = ''
            box.classList.remove('invalid')
        }
        box.addEventListener('input', clear)
        return { read, box, problem, clear }
    })
    const error = (index, message) => {
        const row = rows[(index || 1) - 1]
        if (!row) return
        row.problem.textContent = message
        row.box.classList.add('invalid')
        row.box.querySelector('.selection:enabled, .control:enabled, .mark:enabled')?.focus({ preventScroll: true })
        row.box.scrollIntoView({ block: 'center' })
    }
    const read = () => {
        const values = []
        let bytes = 0
        for (const [i, row] of rows.entries()) {
            row.clear()
            const value = fields[i].disabled ? '' : row.read()
            if (value == null) return error(i + 1, words.invalid)
            bytes += new TextEncoder().encode(value).length
            if (bytes > 65000) return error(i + 1, words.bytes)
            values.push(value)
        }
        return values
    }
    const draft = () => {
        const values = rows.map((row, i) => fields[i].password || fields[i].disabled ? '' : row.read() ?? '')
        if (new TextEncoder().encode(values.join('')).length <= 65000) return { values }
    }
    return { read, error, draft }
}
