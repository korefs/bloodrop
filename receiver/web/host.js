// What WebAssembly cannot reach by itself: WebSocket, WebRTC, the page and the browser's disk.
// Every decision is made in receiver.blood.
import { preferredLanguage, localize } from './languages.js'

const PRESS = 0, TICK = 1, TRACKER_UP = 2, TRACKER_DOWN = 3, TRACKER_SAID = 4, OFFERED = 5, OPENED = 6, DATA = 7, CLOSED = 8, STORED = 9
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:global.stun.twilio.com:3478'] }]
const GATHER_MS = 2500
const DAY = 86400000

const el = id => document.getElementById(id)
const action = el('action'), save = el('save')
const encode = text => new TextEncoder().encode(text)
const slice = (at, length) => new Uint8Array(wasm.memory.buffer, at >>> 0, length >>> 0)
const string = (at, length) => new TextDecoder().decode(slice(at, length))
const NOTHING = new Uint8Array()

let wasm, handle, disk
let trackers = []
const peers = new Map()

function withBytes(data, run) {
  if (!data.length) return run(0, 0)
  const at = wasm.blood_alloc(data.length, 16) >>> 0
  if (!at) throw new Error('out of memory')
  slice(at, data.length).set(data)
  try { return run(at, data.length) } finally { wasm.blood_free(at, data.length) }
}

function tell(kind, who = 0, data = NOTHING) {
  withBytes(data, (at, length) => wasm.receiver_event(handle, kind, who, performance.now(), at, length))
}

// Pieces go to a private file on disk, or to memory where the browser has no such storage.
class Disk {
  constructor() { this.queue = this.open() }

  async open() {
    try {
      const root = await navigator.storage.getDirectory()
      this.folder = await root.getDirectoryHandle('bloodrop', { create: true })
      for await (const old of this.folder.keys()) if (Date.now() - parseInt(old) > DAY) await this.folder.removeEntry(old).catch(() => {})
      this.key = `${Date.now()}-${crypto.randomUUID()}`
      this.file = await this.folder.getFileHandle(this.key, { create: true })
      this.writer = await this.file.createWritable()
    } catch { this.writer = null; this.parts = new Map() }
  }

  then(work) {
    this.queue = this.queue.then(work).then(() => { if (disk === this) tell(STORED, 1) }, () => { if (disk === this) tell(STORED, 0) })
  }

  store(position, data) {
    this.then(() => this.writer ? this.writer.write({ type: 'write', position, data }) : this.parts.set(position, new Blob([data])))
  }

  deliver(name) {
    this.then(async () => {
      if (this.writer) await this.writer.close()
      this.writer = null
      const whole = this.parts ? new Blob([...this.parts].sort((a, b) => a[0] - b[0]).map(p => p[1])) : await this.file.getFile()
      save.href = this.url = URL.createObjectURL(whole)
      save.download = name
    })
  }

  discard() {
    if (this.url) URL.revokeObjectURL(this.url)
    this.queue = this.queue.then(() => this.writer?.abort()).catch(() => {}).then(() => this.key && this.folder.removeEntry(this.key)).catch(() => {})
  }
}

async function offer(id) {
  const pc = new RTCPeerConnection({ iceServers: ICE })
  const channel = pc.createDataChannel('bloodrop')
  channel.binaryType = 'arraybuffer'
  peers.set(id, { pc, channel })
  const alive = () => peers.has(id)
  channel.onopen = () => alive() && tell(OPENED, id)
  channel.onmessage = e => alive() && tell(DATA, id, new Uint8Array(e.data))
  channel.onclose = () => alive() && tell(CLOSED, id)
  pc.onconnectionstatechange = () => pc.connectionState === 'failed' && alive() && tell(CLOSED, id)
  try {
    const gathered = new Promise(done => {
      pc.onicegatheringstatechange = () => pc.iceGatheringState === 'complete' && done()
      setTimeout(done, GATHER_MS)
    })
    await pc.setLocalDescription(await pc.createOffer())
    await gathered
    if (alive()) tell(OFFERED, id, encode(pc.localDescription.sdp))
  } catch { if (alive()) tell(OFFERED, id) }
}

// Only the filename is literal. The other slots carry translation keys from Blood.
const view = { title: 'receive', message: 'loading', button: '' }
const language = el('language')
const preference = 'bloodrop.language'
let saved
try { saved = localStorage.getItem(preference) } catch { /* Storage may be disabled. */ }
language.value = preferredLanguage([saved || '', ...navigator.languages, navigator.language])
language.onchange = () => {
  try { localStorage.setItem(preference, language.value) } catch { /* Keep the choice for this page. */ }
  render()
}

function render() {
  const t = localize(language.value, view)
  document.documentElement.lang = language.value
  document.title = t.title + ' · Bloodrop'
  language.setAttribute('aria-label', t.language)
  el('progress').setAttribute('aria-label', t.progress)
  el('footer').textContent = t.footer
  el('title').textContent = t.title
  el('message').textContent = t.detail
  action.textContent = save.textContent = t.button
}
render()

// These run inside `receiver_event`, so they must never call back into it synchronously.
const page = {
  page_text(slot, at, length) {
    const text = string(at, length)
    if (slot === 1) el('name').textContent = text
    else view[['title', 'name', 'message', 'button'][slot]] = text
  },
  page_look(phase, percent, bytes, speed) {
    Object.assign(view, { percent, bytes, speed })
    render()
    document.body.dataset.phase = phase
    el('progress').value = percent
    action.hidden = phase === 0 || phase === 4
    save.hidden = phase !== 4
  },
  page_dial(id, at, length) {
    if (id === 0) { disk?.discard(); disk = new Disk() }
    const socket = trackers[id] = new WebSocket(string(at, length))
    const current = () => trackers[id] === socket
    socket.onopen = () => current() && tell(TRACKER_UP, id)
    socket.onmessage = e => current() && typeof e.data === 'string' && tell(TRACKER_SAID, id, encode(e.data))
    socket.onclose = () => current() && tell(TRACKER_DOWN, id)
  },
  page_say(id, at, length) { if (trackers[id]?.readyState === 1) trackers[id].send(string(at, length)) },
  page_hang_up_trackers() { for (const socket of trackers) socket?.close(); trackers = [] },
  page_offer(id) { offer(id) },
  page_accept(id, at, length) { peers.get(id)?.pc.setRemoteDescription({ type: 'answer', sdp: string(at, length) }).catch(() => {}) },
  page_send(id, at, length) { const c = peers.get(id)?.channel; if (c?.readyState === 'open') c.send(slice(at, length).slice()) },
  page_hang_up(id) { const peer = peers.get(id); peers.delete(id); peer?.pc.close() },
  page_store(position, at, length) { disk.store(position, slice(at, length).slice()) },
  page_deliver(at, length) { disk.deliver(string(at, length)) },
  page_discard() { disk?.discard(); disk = undefined }
}

try {
  const { instance } = await WebAssembly.instantiateStreaming(fetch('/receiver.wasm'), { env: page })
  wasm = instance.exports
  wasm.__wasm_call_ctors?.()
  handle = withBytes(encode(location.href), (a, n) => withBytes(crypto.getRandomValues(new Uint8Array(12)), (b, m) => wasm.receiver_start(a, n, b, m)))
  // Legacy links kept the magnet in the query; it must not stay in the address bar.
  if (location.search) history.replaceState(null, '', location.pathname + location.hash)
  action.onclick = () => tell(PRESS)
  setInterval(() => tell(TICK), 400)
  addEventListener('pagehide', () => disk?.discard())
  addEventListener('hashchange', () => location.reload())
} catch (e) {
  console.error(e)
  Object.assign(view, { title: 'unsupported', message: 'upgrade', button: '' })
  action.hidden = save.hidden = true
  render()
}
