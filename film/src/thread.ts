// The spoken narrative as a growing thread, drawn as a pure function of
// timeline time so HyperFrames can seek frames in any order.
// Data comes from window.__THREAD (scripts/layout.mjs) and window.__CFG (index.html).
import * as THREE from 'three'
import { addTubeLights, createGlowFx, createPathVisual } from './pathVisuals'

interface ThreadPoint { t: number; speaker: string; pos: [number, number, number] }
interface Cfg {
  /** Source-video seconds at timeline time 0. */
  sourceStart: number
  /** Source seconds per timeline second. */
  rate: number
}
declare global {
  interface Window { __THREAD: { points: ThreadPoint[] }; __CFG: Cfg }
}

const W = 1920
const H = 1080
export const SPEAKER_COLOURS: Record<string, [number, number, number]> = {
  Newman: [1.0, 0.62, 0.2],
  Peterson: [0.25, 0.7, 1.0],
}

const pts = window.__THREAD.points
const cfg = window.__CFG
const N = pts.length

const pos = new Float32Array(N * 3)
const col = new Float32Array(N * 3)
pts.forEach((p, i) => {
  pos.set(p.pos, i * 3)
  col.set(SPEAKER_COLOURS[p.speaker] ?? [1, 1, 1], i * 3)
})

const canvas = document.getElementById('thread-canvas') as HTMLCanvasElement
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
renderer.setPixelRatio(1)
renderer.setSize(W, H, false)
renderer.setClearColor(0x05060a, 1)

const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(45, W / H, 0.05, 100)
addTubeLights(scene)

const glow = createGlowFx(renderer, scene, camera, W, H, 0.04, 3)
glow.setSize(W, H)
const tube = createPathVisual('cividis-tube', scene, 2, glow)
const fill = createPathVisual('glow', scene, 3, glow)
tube.update(pos, col, 0)
fill.update(pos, col, 0)

const shownPos = new Float32Array(N * 3)
const shownCol = new Float32Array(N * 3)
const head = new THREE.Vector3()
const look = new THREE.Vector3()
const tmp = new THREE.Vector3()

/** Fractional index of the thread's head at source time s; below 0 before the first point. */
function headIndex(s: number): number {
  if (s <= pts[0].t) return s < pts[0].t ? -1 : 0
  if (s >= pts[N - 1].t) return N - 1
  let lo = 0, hi = N - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (pts[mid].t <= s) lo = mid; else hi = mid
  }
  return lo + (s - pts[lo].t) / (pts[hi].t - pts[lo].t)
}

function renderAt(t: number) {
  const f = headIndex(cfg.sourceStart + t * cfg.rate)
  let m = 0
  if (f >= 0) {
    const whole = Math.floor(f)
    const frac = f - whole
    m = Math.min(N, whole + (frac > 0 ? 2 : 1))
    shownPos.set(pos.subarray(0, m * 3))
    shownCol.set(col.subarray(0, m * 3))
    if (frac > 0) {
      for (let d = 0; d < 3; d++) {
        const a = pos[whole * 3 + d]
        shownPos[(whole + 1) * 3 + d] = a + (pos[(whole + 1) * 3 + d] - a) * frac
      }
    }
  }
  tube.update(shownPos, shownCol, m)
  fill.update(shownPos, shownCol, m)

  // Camera frames the shape so far, leaning towards the head, and drifts around it
  look.set(pos[0], pos[1], pos[2])
  let radius = 0.5
  if (m > 0) {
    head.set(shownPos[(m - 1) * 3], shownPos[(m - 1) * 3 + 1], shownPos[(m - 1) * 3 + 2])
    look.set(0, 0, 0)
    for (let i = 0; i < m; i++) look.add(tmp.set(shownPos[i * 3], shownPos[i * 3 + 1], shownPos[i * 3 + 2]))
    look.multiplyScalar(1 / m)
    for (let i = 0; i < m; i++) radius = Math.max(radius, tmp.set(shownPos[i * 3], shownPos[i * 3 + 1], shownPos[i * 3 + 2]).distanceTo(look))
    look.lerp(head, 0.2)
  }
  const angle = 0.4 + t * 0.05
  const dist = radius * 2.9
  camera.position.set(look.x + Math.cos(angle) * dist, look.y + dist * 0.3, look.z + Math.sin(angle) * dist)
  camera.lookAt(look)

  glow.render(t, dist, Math.max(1, m), 0.8)
}

window.addEventListener('hf-seek', (e) => renderAt((e as CustomEvent<{ time: number }>).detail.time))
renderAt(0)
