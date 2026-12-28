// The states of the eye. No looks here: the page only learns which state it is in.
// closed, idle, search, found, options, locked, interact, closing
const FOUND = 160, ACT = 130, CLOSING = 170 // Milliseconds of the short states

export function createState(show) {
    let open = false, seen = false, locks = [], index = 0, busy = false, state = 'closed', timer

    function enter(next) {
        if (next === state) return
        const before = state
        state = next
        show(next, before)
    }

    function settle() {
        clearTimeout(timer)
        if (!open) return
        if (busy) enter('interact')
        else if (locks.length) enter(locks[index] ? 'locked' : 'options')
        else enter(seen ? 'search' : 'idle')
    }

    function close() {
        clearTimeout(timer)
        if (state === 'closed') return
        open = busy = false
        enter('closing')
        timer = setTimeout(() => enter('closed'), CLOSING)
    }

    return {
        open() { open = true; seen = busy = false; locks = []; settle() },
        look(value) {
            seen = value
            if (!locks.length && !busy) settle()
        },
        // Every new list passes through "found", so the eye can react to it.
        list(next, at) {
            if (!open) return
            locks = next
            index = at
            busy = false
            if (!locks.length) return settle()
            clearTimeout(timer)
            enter('found')
            timer = setTimeout(settle, FOUND)
        },
        pick(at) { index = at; settle() },
        hold(value) { busy = value; settle() },
        act() {
            if (!open) return
            busy = true
            settle()
            open = false
            timer = setTimeout(close, ACT)
        },
        close
    }
}
