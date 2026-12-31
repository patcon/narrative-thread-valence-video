// Browser viewer (viewer.html): the renders' scene with a camera you can move.
import { createThreadScene, DEFAULT_POSE, type CameraPose, type Thread } from './threadScene'
import { createTicker, TICKER_LEFT } from './ticker'
import { createTranscript } from './transcript'

const CLIP_START = 291 // source seconds at the start of assets/excerpt.mp4
const CLIP_SECONDS = 378
const INTERVIEW = 'https://www.youtube.com/watch?v=aMcjxSThD54'
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const canvas = $<HTMLCanvasElement>('thread-canvas')
const footage = $<HTMLVideoElement>('footage')
const time = $<HTMLInputElement>('time')
const speed = $<HTMLSelectElement>('speed')
const rate = $<HTMLSelectElement>('rate')
const inner = $<HTMLInputElement>('inner')
const bloom = $<HTMLInputElement>('bloom')
const drift = $<HTMLInputElement>('drift')
const play = $<HTMLButtonElement>('play')
const copy = $<HTMLButtonElement>('copy')
const pose = $<HTMLTextAreaElement>('pose')
const personas = [...document.querySelectorAll<HTMLInputElement>('input[name=persona]')]

/** The part of a video element the viewer uses, so it can run without the footage. */
type Clock = Pick<HTMLVideoElement, 'currentTime' | 'duration' | 'paused' | 'playbackRate' | 'muted'> & { play(): Promise<void>; pause(): void }

function silentClock(): Clock {
  let at = 0, since = performance.now(), rate = 1, paused = true
  const now = () => paused ? at : Math.min(CLIP_SECONDS, at + (performance.now() - since) / 1000 * rate)
  const mark = (t = now()) => { at = t; since = performance.now() }
  return {
    duration: CLIP_SECONDS,
    muted: true,
    get currentTime() { return now() },
    set currentTime(t) { mark(t) },
    get paused() { return paused || now() >= CLIP_SECONDS },
    get playbackRate() { return rate },
    set playbackRate(r) { mark(); rate = r },
    async play() { mark(now() >= CLIP_SECONDS ? 0 : now()); paused = false },
    pause() { mark(); paused = true },
  }
}
let clock: Clock = footage

const all = (window as unknown as { __THREADS: { threads: Thread[] } }).__THREADS.threads
// Some maps have no 16x threads
for (const o of rate.options) o.disabled = !all.some(t => t.rate === Number(o.value))
const draw = createThreadScene(canvas, all)
const scrollTranscript = createTranscript($('transcript'))
const ticker = createTicker($<HTMLCanvasElement>('ticker'), all)
// The overlay is laid out at the renders' 1920 px width, then scaled to the picture
new ResizeObserver(() => { $('overlay').style.transform = `scale(${canvas.clientWidth / 1920})` }).observe(canvas)

const cam: CameraPose = { ...DEFAULT_POSE, pan: [0, 0], drift: 0 }
const timeline = () => clock.currentTime / Number(speed.value)

/** Change the drift or speed without the picture jumping. */
let lastTimeline = 0
function keepAngle(change: () => void) {
  const angle = cam.azimuth + lastTimeline * cam.drift
  change()
  cam.azimuth = angle - timeline() * cam.drift
}

const round = (n: number) => Math.round(n * 1000) / 1000
const poseJson = () => JSON.stringify({ azimuth: round(cam.azimuth), elevation: round(cam.elevation), zoom: round(cam.zoom), pan: cam.pan.map(round), drift: cam.drift })

function frame() {
  if (document.activeElement !== time || !clock.paused) time.value = String(clock.currentTime)
  lastTimeline = timeline()
  const s = Math.floor(clock.currentTime)
  $('clock').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  $('inner-value').textContent = Number(inner.value).toFixed(2)
  $('bloom-value').textContent = Number(bloom.value).toFixed(2)
  play.textContent = clock.paused ? 'Play' : 'Pause'
  if (document.activeElement !== pose) pose.value = poseJson()
  scrollTranscript(CLIP_START + clock.currentTime)
  ticker.clear()
  ticker.draw({ rate: Number(rate.value), source: CLIP_START + clock.currentTime, groups: personas.filter(p => p.checked).map(p => p.value), left: TICKER_LEFT })
  draw({
    t: lastTimeline,
    source: CLIP_START + clock.currentTime,
    threads: ['spoken', ...personas.filter(p => p.checked).map(p => `${p.value}@${rate.value}`)],
    inner: Number(inner.value),
    bloom: Number(bloom.value),
    camera: cam,
    settle: Number(speed.value) * 0.875,
    pulse: performance.now() / 1000,
  })
  requestAnimationFrame(frame)
}

const toggle = () => { if (clock.paused) void clock.play(); else clock.pause() }
play.onclick = toggle
time.oninput = () => { clock.currentTime = Number(time.value) }
speed.onchange = () => {
  // The dropdown has already changed, but keepAngle uses the timeline of the last frame drawn
  keepAngle(() => {})
  clock.playbackRate = Number(speed.value)
  clock.muted = speed.value !== '1'
}
drift.onchange = () => keepAngle(() => { cam.drift = drift.checked ? DEFAULT_POSE.drift : 0 })
$('reset').onclick = () => { Object.assign(cam, DEFAULT_POSE, { pan: [0, 0], drift: cam.drift }) }
copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(poseJson())
    copy.textContent = 'Copied'
  } catch {
    pose.select()
    copy.textContent = 'Press ⌘C'
  }
  setTimeout(() => { copy.textContent = 'Copy camera' }, 1500)
}

canvas.oncontextmenu = e => e.preventDefault()
canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); (document.activeElement as HTMLElement | null)?.blur() }
canvas.onpointermove = e => {
  if (!canvas.hasPointerCapture(e.pointerId)) return
  const h = canvas.clientHeight
  if (e.shiftKey || e.buttons & 2) {
    cam.pan[0] -= e.movementX / h * 2.7 / cam.zoom
    cam.pan[1] += e.movementY / h * 2.7 / cam.zoom
  } else {
    cam.azimuth += e.movementX / h * 4
    cam.elevation = Math.max(-1.5, Math.min(1.5, cam.elevation + e.movementY / h * 4))
  }
}
canvas.addEventListener('wheel', e => {
  e.preventDefault()
  cam.zoom = Math.max(0.3, Math.min(12, cam.zoom * Math.exp(-e.deltaY * 0.0015)))
}, { passive: false })
window.addEventListener('keydown', e => {
  if (e.code !== 'Space' || /^(BUTTON|INPUT|SELECT|TEXTAREA)$/.test((e.target as HTMLElement).tagName)) return
  e.preventDefault()
  toggle()
})

const start = () => {
  time.max = String(clock.duration)
  clock.playbackRate = Number(speed.value)
  clock.currentTime = clock.duration * 0.6
}
const startSilent = () => {
  clock = silentClock()
  const link = $<HTMLAnchorElement>('source-link')
  link.hidden = false
  footage.hidden = true
  link.onclick = () => { link.href = `${INTERVIEW}&t=${Math.floor(CLIP_START + clock.currentTime)}s` }
  speed.options[0].textContent = '1×'
  start()
}
if (!footage.getAttribute('src') || footage.error) startSilent()
else if (footage.readyState >= 1) start()
else {
  footage.addEventListener('loadedmetadata', start, { once: true })
  footage.addEventListener('error', startSilent, { once: true })
}
frame()
