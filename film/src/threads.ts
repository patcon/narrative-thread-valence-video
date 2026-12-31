// Test renders of several narratives, drawn as a pure function of timeline time so
// HyperFrames can seek frames in any order.
// Data: window.__THREADS (scripts/layout.mjs). What plays when: window.__CFG (tests/make.mjs).
import { sourceAfter, speedAt, type Paced } from './pace'
import { createThreadScene, type CameraPose, type Thread } from './threadScene'
import { createTranscript } from './transcript'
import { createTicker, TICKER_LEFT } from './ticker'
import { createWipe, type Finale } from './wipe'

interface Segment extends Paced {
  /** Timeline seconds this segment covers. */
  from: number
  to: number
  /** Source-video seconds at `from`. */
  sourceStart: number
  /** Thread ids drawn during this segment. */
  threads: string[]
  /** Opacity of the inner narratives. */
  inner?: number
  camera?: Partial<CameraPose>
}
declare global {
  interface Window { __THREADS: { threads: Thread[] }; __CFG: { segments: Segment[]; bloom?: number; finale?: Finale | null } }
}

const cfg = window.__CFG
const used = new Set([...cfg.segments, ...(cfg.finale?.stages ?? [])].flatMap(s => s.threads))
const canvas = document.getElementById('thread-canvas') as HTMLCanvasElement
const draw = createThreadScene(
  canvas,
  window.__THREADS.threads.filter(t => used.has(t.id)),
  window.__THREADS.threads,
)
const transcript = document.getElementById('transcript')!
const scrollTranscript = createTranscript(transcript)
const finale = cfg.finale
const badge = document.getElementById('speed')
const all = window.__THREADS.threads
const ticker = createTicker(document.getElementById('ticker') as HTMLCanvasElement, all)
const drawWipe = finale && createWipe(document.getElementById('wipe-layer')!, canvas, draw, ticker, finale, all)
/** Points in the finale's first stage, which is what the last segment was showing. */
const firstStagePoints = all.filter(t => finale?.stages[0].threads.includes(t.id)).reduce((n, t) => n + t.points.length, 0)

function renderAt(t: number) {
  const seg = cfg.segments.find(s => t >= s.from && t < s.to) ?? cfg.segments[cfg.segments.length - 1]
  const source = seg.sourceStart + sourceAfter(seg, Math.min(t, seg.to) - seg.from)
  scrollTranscript(source)
  ticker.clear()
  const speed = speedAt(seg, t - seg.from)
  if (badge) badge.textContent = `${speed < 1.05 || speed > 7.95 ? Math.round(speed) : speed.toFixed(1)}×`
  if (finale && drawWipe) {
    transcript.style.opacity = String(Math.max(0, Math.min(1, finale.from - t)))
    document.getElementById('wipe-layer')!.hidden = t < finale.from
    if (t >= finale.from) return drawWipe(t, { t, source, camera: seg.camera, bloom: cfg.bloom, bloomPoints: firstStagePoints })
  }
  const inner = seg.threads.filter(id => id.includes('@')).map(id => id.split('@'))
  if (inner.length) ticker.draw({ rate: Number(inner[0][1]), source, groups: inner.map(([group]) => group), left: TICKER_LEFT })
  draw({
    t,
    source,
    threads: seg.threads,
    settle: speed * 0.875,
    inner: seg.inner,
    camera: seg.camera,
    bloom: cfg.bloom,
  })
}

window.addEventListener('hf-seek', (e) => renderAt((e as CustomEvent<{ time: number }>).detail.time))
renderAt(0)
