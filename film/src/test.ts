// Step 1 of PLAN.md: a ten-second test of the tube and glow thread, drawn as a
// pure function of timeline time so HyperFrames can seek frames in any order.
import * as THREE from 'three'
import { addTubeLights, createGlowFx, createPathVisual, hash01 } from './pathVisuals'

const W = 1920
const H = 1080
const DURATION = 10
const N = 60

const SPEAKER_A = [1.0, 0.62, 0.2]
const SPEAKER_B = [0.25, 0.7, 1.0]

/** Dummy thread: a seeded smooth walk, with the "speaker" changing every few points. */
function dummyPath() {
  const pos = new Float32Array(N * 3)
  const col = new Float32Array(N * 3)
  const p = [0, 0, 0]
  const v = [0.2, 0.05, 0]
  let speaker = 0
  for (let i = 0; i < N; i++) {
    for (let d = 0; d < 3; d++) {
      v[d] = v[d] * 0.75 + (hash01(i * 3 + d + 11) - 0.5) * 0.28
      p[d] += v[d]
      pos[i * 3 + d] = p[d]
    }
    if (hash01(i + 500) < 0.22) speaker = 1 - speaker
    const c = speaker === 0 ? SPEAKER_A : SPEAKER_B
    col.set(c, i * 3)
  }
  return { pos, col }
}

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

const { pos, col } = dummyPath()
const shownPos = new Float32Array(N * 3)
const head = new THREE.Vector3()
const look = new THREE.Vector3()
const tmp = new THREE.Vector3()

function renderAt(t: number) {
  // Fractional node index of the thread's head
  const f = Math.min(N - 1, 1 + (t / DURATION) * (N - 2))
  const whole = Math.floor(f)
  const frac = f - whole
  const m = Math.min(N, whole + 2)
  shownPos.set(pos.subarray(0, m * 3))
  if (whole + 1 < N) {
    for (let d = 0; d < 3; d++) {
      const a = pos[whole * 3 + d]
      shownPos[(whole + 1) * 3 + d] = a + (pos[(whole + 1) * 3 + d] - a) * frac
    }
  }
  tube.update(shownPos, col, m)
  fill.update(shownPos, col, m)

  // Camera frames the whole shape so far, leaning towards the head, and drifts around it
  head.set(shownPos[(m - 1) * 3], shownPos[(m - 1) * 3 + 1], shownPos[(m - 1) * 3 + 2])
  look.set(0, 0, 0)
  for (let i = 0; i < m; i++) look.add(tmp.set(shownPos[i * 3], shownPos[i * 3 + 1], shownPos[i * 3 + 2]))
  look.multiplyScalar(1 / m)
  let radius = 0.6
  for (let i = 0; i < m; i++) radius = Math.max(radius, tmp.set(shownPos[i * 3], shownPos[i * 3 + 1], shownPos[i * 3 + 2]).distanceTo(look))
  look.lerp(head, 0.2)
  const angle = 0.4 + t * 0.12
  const dist = radius * 2.9
  camera.position.set(look.x + Math.cos(angle) * dist, look.y + dist * 0.3, look.z + Math.sin(angle) * dist)
  camera.lookAt(look)

  glow.render(t, dist, m, 0.8)
}

window.addEventListener('hf-seek', (e) => renderAt((e as CustomEvent<{ time: number }>).detail.time))
renderAt(0)
