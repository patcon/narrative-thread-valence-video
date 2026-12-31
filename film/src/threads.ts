// Several narratives as growing threads: the spoken one and personas' inner ones.
// Drawn as a pure function of timeline time so HyperFrames can seek frames in any order.
// Data: window.__THREADS (scripts/layout.mjs). What plays when: window.__CFG (tests/make.mjs).
import * as THREE from 'three'
import { addTubeLights, createGlowFx, createPathVisual, type PathVisual } from './pathVisuals'

interface Point { t: number; speaker?: string; pos: [number, number, number] }
interface Thread { id: string; kind: 'spoken' | 'inner'; persona?: string; rate?: number; points: Point[] }
interface Segment {
  /** Timeline seconds this segment covers. */
  from: number
  to: number
  /** Source-video seconds at `from`, and source seconds per timeline second. */
  sourceStart: number
  rate: number
  /** Thread ids drawn during this segment. */
  threads: string[]
}
interface Cfg { segments: Segment[]; bloom?: number }
declare global {
  interface Window { __THREADS: { threads: Thread[] }; __CFG: Cfg }
}

const W = 1920
const H = 1080
const SPEAKER: Record<string, number[]> = { Newman: [1.0, 0.62, 0.2], Peterson: [0.25, 0.7, 1.0] }
const PERSONA: Record<string, number[]> = {
  'with-her': [1.0, 0.3, 0.65],
  'with-him': [0.3, 0.9, 0.45],
  'follows-the-data': [0.65, 0.5, 1.0],
  'lives-it': [1.0, 0.9, 0.3],
}

const cfg = window.__CFG
const used = new Set(cfg.segments.flatMap(s => s.threads))

const canvas = document.getElementById('thread-canvas') as HTMLCanvasElement
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
renderer.setPixelRatio(1)
renderer.setSize(W, H, false)
renderer.setClearColor(0x05060a, 1)

const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(45, W / H, 0.05, 100)
// Shift the picture right and up, clear of the footage inset at bottom left
camera.setViewOffset(W, H, -230, 70, W, H)
addTubeLights(scene)

const glow = createGlowFx(renderer, scene, camera, W, H, 0.04, 3)
glow.setSize(W, H)

interface Drawn { thread: Thread; pos: Float32Array; col: Float32Array; shown: Float32Array; tube: PathVisual; fill: PathVisual; m: number }
const drawn = new Map<string, Drawn>()
for (const thread of window.__THREADS.threads) {
  if (!used.has(thread.id)) continue
  const n = thread.points.length
  const pos = new Float32Array(n * 3)
  const col = new Float32Array(n * 3)
  thread.points.forEach((p, i) => {
    pos.set(p.pos, i * 3)
    col.set(thread.kind === 'spoken' ? SPEAKER[p.speaker ?? ''] ?? [1, 1, 1] : PERSONA[thread.persona ?? ''] ?? [1, 1, 1], i * 3)
  })
  const width = thread.kind === 'spoken' ? 2 : 1
  const tube = createPathVisual('cividis-tube', scene, width, glow)
  const fill = createPathVisual('glow', scene, 3, glow)
  // Inner narratives glow less, so their colours survive the bloom where threads cross
  if (thread.kind === 'inner') fill.setEmphasis({ lineOpacity: 1, dimmed: true, renderOrder: 0 })
  drawn.set(thread.id, { thread, pos, col, shown: new Float32Array(n * 3), m: 0, tube, fill })
}

/** Fractional index of a thread's head at source time s; below 0 before its first point. */
function headIndex(pts: Point[], s: number): number {
  const n = pts.length
  if (s < pts[0].t) return -1
  if (s >= pts[n - 1].t) return n - 1
  let lo = 0, hi = n - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (pts[mid].t <= s) lo = mid; else hi = mid
  }
  return lo + (s - pts[lo].t) / (pts[hi].t - pts[lo].t)
}

const look = new THREE.Vector3()
const tmp = new THREE.Vector3()

function renderAt(t: number) {
  const seg = cfg.segments.find(s => t >= s.from && t < s.to) ?? cfg.segments[cfg.segments.length - 1]
  const s = seg.sourceStart + (Math.min(t, seg.to) - seg.from) * seg.rate

  let count = 0
  look.set(0, 0, 0)
  for (const d of drawn.values()) {
    d.m = 0
    if (seg.threads.includes(d.thread.id)) {
      const f = headIndex(d.thread.points, s)
      if (f >= 0) {
        const n = d.thread.points.length
        const whole = Math.floor(f)
        const frac = f - whole
        d.m = Math.min(n, whole + (frac > 0 ? 2 : 1))
        d.shown.set(d.pos.subarray(0, d.m * 3))
        if (frac > 0) {
          for (let k = 0; k < 3; k++) {
            const a = d.pos[whole * 3 + k]
            d.shown[(whole + 1) * 3 + k] = a + (d.pos[(whole + 1) * 3 + k] - a) * frac
          }
        }
      }
    }
    d.tube.update(d.shown, d.col, d.m)
    d.fill.update(d.shown, d.col, d.m)
    for (let i = 0; i < d.m; i++) { look.add(tmp.set(d.shown[i * 3], d.shown[i * 3 + 1], d.shown[i * 3 + 2])); count++ }
  }

  // Camera frames everything drawn so far and drifts around it
  let radius = 0.5
  if (count > 0) {
    look.multiplyScalar(1 / count)
    for (const d of drawn.values()) {
      for (let i = 0; i < d.m; i++) radius = Math.max(radius, tmp.set(d.shown[i * 3], d.shown[i * 3 + 1], d.shown[i * 3 + 2]).distanceTo(look))
    }
  } else {
    const first = drawn.values().next().value
    if (first) look.set(first.pos[0], first.pos[1], first.pos[2])
  }
  const angle = 0.4 + t * 0.05
  const dist = radius * 3.1
  camera.position.set(look.x + Math.cos(angle) * dist, look.y + dist * 0.3, look.z + Math.sin(angle) * dist)
  camera.lookAt(look)

  glow.render(t, dist, Math.max(1, count), cfg.bloom ?? 0.5)
}

window.addEventListener('hf-seek', (e) => renderAt((e as CustomEvent<{ time: number }>).detail.time))
renderAt(0)
