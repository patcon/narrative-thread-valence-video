// One thread as a shaded tube wrapped in sparkles. The whole thread is built once along its finished
// curve; growing only uncovers it, so nothing already drawn moves. Sparkles light up where the tip
// passes: each flashes, drifts out from the thread to its resting place, and settles.
import * as THREE from 'three'
import { hash01, type GlowFx } from './pathVisuals'

const RADIAL = 10
const TUBE_RADIUS = 0.025 / 3 // per unit of width
const PER_SEGMENT = 20
const JITTER = 0.03
const BRIGHTNESS = 1.8

export interface GrowingThread {
  /** Uncover up to fractional point index `head` at source time `now`; a new sparkle settles in `settle` source seconds. */
  grow(head: number, now: number, settle: number): void
  setShown(on: boolean): void
  setOpacity(opacity: number): void
}

const sparkVertex = /* glsl */`
attribute vec3 aColor;
attribute vec3 aJitter;
attribute float aSeed;
attribute float aIndex;
attribute float aBorn;
uniform float uHead;
uniform float uNow;
uniform float uSettle;
uniform float uScale;
uniform float uSize;
varying vec3 vColor;
varying float vSeed;
varying float vFlash;

void main() {
  vColor = aColor;
  vSeed = aSeed;
  float age = clamp((uNow - aBorn) / (uSettle * (0.6 + 0.8 * aSeed)), 0.0, 1.0);
  vFlash = pow(1.0 - age, 3.0);
  vec3 p = position + aJitter * (1.0 - vFlash);
  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = (1.2 + 2.5 / -mvPosition.z) * (0.4 + 0.6 * aSeed) * uScale * uSize * (1.0 + 1.3 * vFlash);
  gl_Position = projectionMatrix * mvPosition;
  if (aIndex > uHead) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // not reached yet: off screen
}
`
const sparkFragment = /* glsl */`
uniform float uTime;
uniform float uBrightness;
uniform float uOpacity;
varying vec3 vColor;
varying float vSeed;
varying float vFlash;

void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float alpha = (1.0 - smoothstep(0.25, 0.5, d)) * min(1.0, uOpacity * (1.0 + 2.5 * vFlash));
  float pulse = 0.65 + 0.35 * sin(vSeed * 50.0 + uTime * 2.5);
  gl_FragColor = vec4(vColor * mix(pulse, 1.0, vFlash) * uBrightness * (1.0 + 1.5 * vFlash), alpha);
}
`

/** Curve sampled by point index, so t = i / (n - 1) lands exactly on point i. */
class PointCurve extends THREE.CatmullRomCurve3 {
  getPointAt(u: number, target?: THREE.Vector3) { return this.getPoint(u, target) }
  getTangentAt(u: number, target?: THREE.Vector3) { return this.getTangent(u, target) }
}

export function createGrowingThread(
  scene: THREE.Scene, glow: GlowFx,
  { pos, col, times, width, dim }: { pos: Float32Array; col: Float32Array; times: number[]; width: number; dim: boolean },
): GrowingThread {
  const n = times.length
  const points = times.map((_, i) => new THREE.Vector3().fromArray(pos, i * 3))
  const curve = new PointCurve(points, false, 'centripetal')
  const head = { value: -1 }
  const now = { value: 0 }
  const settle = { value: 7 }
  const opacity = { value: 1 }
  const between = (i: number, f: number, k: number) => col[i * 3 + k] + (col[i * 3 + 3 + k] - col[i * 3 + k]) * f

  // Tube
  const perSeg = Math.max(6, Math.min(24, Math.round(2400 / n)))
  const rings = (n - 1) * perSeg
  const tubeGeo = new THREE.TubeGeometry(curve, rings, TUBE_RADIUS * width, RADIAL, false)
  const count = tubeGeo.attributes.position.count
  const tubeCol = new Float32Array(count * 3)
  const tubeIndex = new Float32Array(count)
  for (let v = 0; v < count; v++) {
    const at = Math.floor(v / (RADIAL + 1)) / perSeg
    const i = Math.min(n - 2, Math.floor(at))
    // Alternate brightness from point to point, to show their spacing
    const bright = i % 2 === 0 ? 1.2 : 0.7
    for (let k = 0; k < 3; k++) tubeCol[v * 3 + k] = Math.min(1, between(i, at - i, k) * bright)
    tubeIndex[v] = at
  }
  tubeGeo.setAttribute('color', new THREE.BufferAttribute(tubeCol, 3))
  tubeGeo.setAttribute('aIndex', new THREE.BufferAttribute(tubeIndex, 1))
  // Transparent even when solid: three.js draws transparent things last, and renderOrder then puts
  // the solid thread after the see-through ones, so they never cover it
  const tubeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.1, transparent: true, depthWrite: !dim })
  tubeMat.onBeforeCompile = shader => {
    shader.uniforms.uHead = head
    shader.vertexShader = 'attribute float aIndex;\nvarying float vIndex;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vIndex = aIndex;')
    shader.fragmentShader = 'uniform float uHead;\nvarying float vIndex;\n' + shader.fragmentShader.replace('void main() {', 'void main() {\n  if (vIndex > uHead) discard;')
  }
  const tube = new THREE.Mesh(tubeGeo, tubeMat)
  tube.renderOrder = dim ? 0 : 1

  // Sparkles
  const m = (n - 1) * PER_SEGMENT
  const at = new Float32Array(m * 3), jitter = new Float32Array(m * 3), color = new Float32Array(m * 3)
  const seed = new Float32Array(m), index = new Float32Array(m), born = new Float32Array(m)
  const p = new THREE.Vector3()
  for (let g = 0; g < m; g++) {
    const i = Math.floor(g / PER_SEGMENT)
    const f = (g % PER_SEGMENT + 1) / (PER_SEGMENT + 1)
    curve.getPoint((i + f) / (n - 1), p).toArray(at, g * 3)
    for (let k = 0; k < 3; k++) {
      jitter[g * 3 + k] = (hash01(g * 4 + k) - 0.5) * 2 * JITTER
      color[g * 3 + k] = between(i, f, k)
    }
    seed[g] = hash01(g * 4 + 3)
    index[g] = i + f
    born[g] = times[i] + (times[i + 1] - times[i]) * f
  }
  const sparkGeo = new THREE.BufferGeometry()
  for (const [name, data, size] of [['position', at, 3], ['aJitter', jitter, 3], ['aColor', color, 3], ['aSeed', seed, 1], ['aIndex', index, 1], ['aBorn', born, 1]] as const) {
    sparkGeo.setAttribute(name, new THREE.BufferAttribute(data, size))
  }
  const sparks = new THREE.Points(sparkGeo, new THREE.ShaderMaterial({
    uniforms: {
      uTime: glow.uniforms.uTime, uScale: glow.uniforms.uScale, uSize: glow.uniforms.uFillSize,
      uHead: head, uNow: now, uSettle: settle, uOpacity: opacity, uBrightness: { value: dim ? BRIGHTNESS * 0.45 : BRIGHTNESS },
    },
    vertexShader: sparkVertex,
    fragmentShader: sparkFragment,
    transparent: true,
    depthWrite: false,
  }))
  sparks.renderOrder = dim ? 0 : 2

  for (const o of [tube, sparks]) { o.frustumCulled = false; scene.add(o) }
  return {
    grow(h, t, s) { head.value = h; now.value = t; settle.value = s },
    setShown(on) { tube.visible = sparks.visible = on },
    setOpacity(o) { opacity.value = tubeMat.opacity = o },
  }
}
