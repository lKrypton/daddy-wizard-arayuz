// Every sort of item has three sounds: pick, put and use. A missing file stays silent.
const board = { context: null, gain: null, own: 1, live: 0, last: -1000, files: new Map() }

function loudness() {
  if (board.gain) board.gain.gain.value = Math.min(1, (setup.volume === undefined ? 60 : setup.volume) / 100) * board.own
}

function listenBoard() {
  if (board.context) return board.context
  board.context = new AudioContext()
  board.gain = board.context.createGain()
  board.gain.connect(board.context.destination)
  loudness()
  return board.context
}

function loadSound(file) {
  if (!board.files.has(file)) {
    board.files.set(file, fetch(`sounds/${file}.ogg`)
      .then(answer => answer.ok ? answer.arrayBuffer() : null)
      .then(data => data && listenBoard().decodeAudioData(data))
      .catch(() => null))
  }
  return board.files.get(file)
}

// The families in the bag are read when it opens, so the first touch is not late.
function warmSounds(rows) {
  for (const family of new Set(rows.map(row => info(row).sound).filter(Boolean))) {
    for (const act of ['pick', 'put']) loadSound(`${family}-${act}`)
  }
}

// The sound layer of the server answers first. True when it has the sound, so ours stays silent.
async function layered(data) {
  const answer = await post('sfx', data).catch(() => null)
  return Boolean(answer && answer.played)
}

// At most four at once and never two in the same moment. `pitch` tells a split or a stack from a whole item.
async function play(one, act, pitch = 1, cue) {
  const family = info(one).sound, now = performance.now()
  if (!family || !board.own || setup.volume === 0 || board.live > 3 || now - board.last < 60) return
  board.last = now
  if (await layered({ cue, family, kind: info(one).kind, act, pitch })) return
  board.live++
  const free = () => { board.live-- }
  const buffer = await loadSound(`${family}-${act}`)
  if (!buffer || performance.now() - now > 400) return free()
  const context = listenBoard()
  if (context.state === 'suspended') context.resume()
  const source = context.createBufferSource()
  source.buffer = buffer
  source.playbackRate.value = pitch * (0.96 + Math.random() * 0.08)
  source.connect(board.gain)
  source.onended = free
  source.start()
}
