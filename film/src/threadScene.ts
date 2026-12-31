// The scene for several narratives: the spoken thread, and personas' inner ones behind it.
// Shared by the renders (threads.ts) and the browser viewer (viewer.ts), so both draw the same picture.
import * as THREE from 'three'
import { createGrowingThread } from './growingThread'
import { addTubeLights, createGlowFx } from './pathVisuals'

export interface Point { t: number; speaker?: string; pos: [number, number, number] }
export interface Thread { id: string; kind: 'spoken' | 'inner'; persona?: string; rate?: number; points: Point[] }

/** Where the camera sits, relative to the automatic framing (which fits every thread grown so far, shown or not). */
export interface CameraPose {
  /** Radians around the thread at timeline time 0. */
  azimuth: number
  /** Radians above the horizontal. */
  elevation: number
  /** 1 fits everything; 2 is twice as close. */
  zoom: number
  /** Shift of the look-at point right and up, in multiples of the framed radius. */
  pan: [number, number]
  /** Radians per timeline second. */
  drift: number
}
export const DEFAULT_POSE: CameraPose = { azimuth: 0.4, elevation: Math.atan(0.3), zoom: 1, pan: [0, 0], drift: 0.05 }
export const DEFAULT_INNER = 0.35

export interface Frame {
  /** Timeline seconds: drives the camera's drift. */
  t: number
  /** Source-video seconds: how far each thread has grown. */
  source: number
  threads: string[]
  /** Opacity of the inner narratives. */
  inner?: number
  camera?: Partial<CameraPose>
  bloom?: number
  /** Seconds for the glow's pulse; defaults to t. */
  pulse?: number
  /** Source seconds a new sparkle takes to settle; scale it with the playback speed. */
  settle?: number
  /** 0 leaves room for the column on the left; 1 puts the threads mid-picture. */
  centre?: number
  /** Thins the bloom as if this many points were drawn, so pictures being compared glow alike. */
  bloomPoints?: number
}

export const W = 1920
export const H = 1080
const SPEAKER: Record<string, number[]> = { Newman: [1.0, 0.42, 0.06], Peterson: [0.25, 0.7, 1.0] }
const PERSONA: Record<string, number[]> = {
  'with-her': [1.0, 0.3, 0.65],
  'with-him': [0.3, 0.9, 0.45],
  'follows-the-data': [0.65, 0.5, 1.0],
  'lives-it': [0.9, 0.9, 0.9],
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

/**
 * Returns a function that draws one frame, purely from its arguments.
 * The camera fits `framed`, not just what a frame shows, so switching threads on and off never moves the picture.
 */
export function createThreadScene(canvas: HTMLCanvasElement, threads: Thread[], framed: Thread[] = threads) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(1)
  renderer.setSize(W, H, false)
  renderer.setClearColor(0x05060a, 1)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(45, W / H, 0.05, 100)
  addTubeLights(scene)
  const glow = createGlowFx(renderer, scene, camera, W, H, 0.04, 3)
  glow.setSize(W, H)

  const drawn = threads.map(thread => {
    const spoken = thread.kind === 'spoken'
    const colour = (p: Point) => (spoken ? SPEAKER[p.speaker ?? ''] : PERSONA[thread.persona ?? '']) ?? [1, 1, 1]
    return {
      thread,
      visual: createGrowingThread(scene, glow, {
        pos: Float32Array.from(thread.points.flatMap(p => p.pos)),
        col: Float32Array.from(thread.points.flatMap(colour)),
        times: thread.points.map(p => p.t),
        width: spoken ? 2 : 1,
        dim: !spoken,
      }),
    }
  })

  const look = new THREE.Vector3()
  const tmp = new THREE.Vector3()
  const right = new THREE.Vector3()
  const up = new THREE.Vector3()

  /** Aim `look` at the middle of every thread grown so far, drawn or not, and return their radius. */
  const heads = framed.map(() => new THREE.Vector3())
  const fit = (source: number): number => {
    const at = framed.map(t => headIndex(t.points, source))
    let n = 0
    look.set(0, 0, 0)
    framed.forEach((t, k) => {
      if (at[k] < 0) return
      const whole = Math.floor(at[k])
      heads[k].fromArray(t.points[whole].pos)
      if (at[k] > whole) heads[k].lerp(tmp.fromArray(t.points[whole + 1].pos), at[k] - whole)
      for (let i = 0; i <= whole; i++) look.add(tmp.fromArray(t.points[i].pos))
      look.add(heads[k])
      n += whole + 2
    })
    if (n === 0) { look.fromArray(framed[0].points[0].pos); return 0.5 }
    look.multiplyScalar(1 / n)
    let radius = 0.5
    framed.forEach((t, k) => {
      if (at[k] < 0) return
      for (let i = 0; i <= at[k]; i++) radius = Math.max(radius, tmp.fromArray(t.points[i].pos).distanceTo(look))
      radius = Math.max(radius, heads[k].distanceTo(look))
    })
    return radius
  }

  return function draw(frame: Frame) {
    const pose = { ...DEFAULT_POSE, ...frame.camera }
    let count = 0
    for (const { thread, visual } of drawn) {
      const on = frame.threads.includes(thread.id)
      visual.setShown(on)
      if (!on) continue
      const head = headIndex(thread.points, frame.source)
      visual.grow(head, frame.source, frame.settle ?? 7)
      if (thread.kind === 'inner') visual.setOpacity(frame.inner ?? DEFAULT_INNER)
      count += Math.floor(head) + 1
    }
    const radius = fit(frame.source)
    // Keep the threads clear of the text along the bottom and, until the finale, of the column on the left
    const aside = 1 - (frame.centre ?? 0)
    camera.setViewOffset(W, H, -350 * aside, 120, W, H)

    const angle = pose.azimuth + frame.t * pose.drift
    const dist = radius * 3.237 / pose.zoom / (0.88 - 0.1 * aside)
    const ce = Math.cos(pose.elevation), se = Math.sin(pose.elevation)
    const ca = Math.cos(angle), sa = Math.sin(angle)
    right.set(sa, 0, -ca)
    up.set(-ca * se, ce, -sa * se)
    look.addScaledVector(right, pose.pan[0] * radius).addScaledVector(up, pose.pan[1] * radius)
    camera.position.set(look.x + ca * ce * dist, look.y + se * dist, look.z + sa * ce * dist)
    camera.lookAt(look)

    glow.render(frame.pulse ?? frame.t, dist, frame.bloomPoints ?? Math.max(1, count), frame.bloom ?? 0.5)
  }
}
