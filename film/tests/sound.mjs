// Writes assets/sound-<name>.m4a for a test render: a soft bed, a note each time the
// speaker changes and, if the spec sets `ticks`, a quiet high tick for each inner thought, all placed from the data. Everything is synthesised
// here, so there is nothing to license, and the same spec always gives the same sound.
// Usage (from film/): node tests/sound.mjs tests/<name>.json
import { finaleOf } from './finale.mjs'
import { sourceAfter, speedAt, timeUntil } from '../src/pace.ts'
import { execFileSync } from 'node:child_process'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'

const spec = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const moments = JSON.parse(readFileSync('../data/moments.json', 'utf8'))
globalThis.window = {}
new Function(readFileSync(`lib/data-threads-${spec.mode}.js`, 'utf8'))()
const threads = new Map(window.__THREADS.threads.map(t => [t.id, t]))

const SR = 44100
const CLIP_START = 291
const talkEnd = spec.segments.reduce((n, s) => n + s.seconds, 0)
const finale = finaleOf(spec, talkEnd)
const total = finale?.to ?? talkEnd
const N = Math.ceil(total * SR)
const dry = [new Float32Array(N), new Float32Array(N)]
const wet = [new Float32Array(N), new Float32Array(N)]
const hz = midi => 440 * 2 ** ((midi - 69) / 12)
const hash = n => { const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x) }

// A sine table: Math.sin itself makes a long render take minutes
const TABLE = Float32Array.from({ length: 16384 }, (_, i) => Math.sin(i / 16384 * 2 * Math.PI))
const sin = x => TABLE[Math.floor(x * 2607.5945876) & 16383]

/** A struck note: quick attack, exponential fade. `pan` runs from 0 (left) to 1 (right). */
function strike(at, midi, gain, decay, pan, bright) {
  const from = Math.floor(at * SR)
  const len = Math.min(N - from, Math.floor(decay * 6 * SR))
  const w = 2 * Math.PI * hz(midi) / SR
  const l = Math.cos(pan * Math.PI / 2) * gain, r = Math.sin(pan * Math.PI / 2) * gain
  for (let i = 0; i < len; i++) {
    const t = i / SR
    const v = Math.min(1, t / 0.006) * Math.exp(-t / decay) * (sin(w * i) + bright * Math.exp(-t / decay * 2) * sin(2.001 * w * i))
    dry[0][from + i] += v * l; dry[1][from + i] += v * r
    wet[0][from + i] += v * l; wet[1][from + i] += v * r
  }
}

/** A slow chord that swells in and out. */
function pad(at, seconds, midis, gain) {
  const from = Math.max(0, Math.floor(at * SR))
  const len = Math.min(N - from, Math.floor(seconds * SR))
  midis.forEach((midi, k) => {
    for (const side of [0, 1]) {
      const w = 2 * Math.PI * hz(midi + (side ? 0.04 : -0.04)) / SR
      for (let i = 0; i < len; i++) {
        const env = Math.sin(Math.PI * i / len) ** 2
        const v = env * gain * (sin(w * i + k) + 0.25 * sin(2 * w * i)) * (0.8 + 0.2 * sin(i / SR * 0.7 + k * 2))
        dry[side][from + i] += v; wet[side][from + i] += v * 0.5
      }
    }
  })
}

// D minor pentatonic throughout, so any notes that coincide agree
const SPOKEN = { Newman: { note: 69, pan: 0.3 }, Peterson: { note: 50, pan: 0.7 } }
const TICKS = { 'with-her': [81, 0.2], 'with-him': [86, 0.8], 'follows-the-data': [84, 0.4], 'lives-it': [89, 0.65] }
const CHORDS = [[38, 50, 57, 65], [34, 53, 58, 62], [41, 48, 57, 60], [36, 52, 55, 60]]

for (let t = -4, i = 0; t < total; t += 8, i++) pad(t, 16, CHORDS[i % CHORDS.length], 0.03)

let from = 0
for (const seg of spec.segments) {
  const start = seg.sourceStart ?? CLIP_START
  const at = source => source < start ? -1 : from + timeUntil(seg, source - start)
  const inside = t => t >= from && t < from + seg.seconds
  if (from > 0) strike(from, 38, 0.3, 1.6, 0.5, 0.5) // a new segment begins

  // One note when the speaker changes, always the same note for the same speaker
  moments.forEach((m, i) => {
    if (m.speaker === moments[i - 1]?.speaker || !inside(at(m.start))) return
    const { note, pan } = SPOKEN[m.speaker]
    strike(at(m.start), note, 0.25, 0.6, pan, 0.4)
  })

  const inner = spec.ticks ? seg.threads.map(id => threads.get(id)).filter(t => t.kind === 'inner') : []
  const perSecond = inner.reduce((n, t) => n + t.points.length, 0) / seg.seconds
  const gain = 0.025 / Math.sqrt(Math.max(1, perSecond / 2)) // many ticks a second must not add up to a roar
  inner.forEach(t => t.points.forEach((p, i) => {
    if (!inside(at(p.t))) return
    const [note, pan] = TICKS[t.persona]
    const step = [0, 3, 5, 7, 10][Math.floor(hash(i * 7 + note) * 5)]
    // 81 = A5, 84 = C6, 86 = D6, 89 = F6: snap the raised note back to the scale
    let midi = note + step
    while (![2, 5, 7, 9, 0].includes(midi % 12)) midi--
    strike(at(p.t), midi, gain, 0.07, pan, 0.2)
  }))
  from += seg.seconds
}

/** A breath of filtered noise that swells and moves from left to right with the wipe. */
function sweep(at, seconds, gain) {
  const from = Math.floor(at * SR), len = Math.floor(seconds * SR)
  let a = 0, b = 0
  for (let i = 0; i < len; i++) {
    const p = i / len
    const cut = 0.02 + 0.1 * p
    a += (hash(i) * 2 - 1 - a) * cut
    b += (a - b) * cut
    const v = b * gain * Math.sin(Math.PI * p) ** 2
    const l = v * Math.cos(p * Math.PI / 2), r = v * Math.sin(p * Math.PI / 2)
    dry[0][from + i] += l; dry[1][from + i] += r
    wet[0][from + i] += l; wet[1][from + i] += r
  }
}
// The replay behind the wipe has its speaker changes too, softer
if (finale) moments.forEach((m, i) => {
  const t = finale.replay.from + (m.start - finale.replay.start) / finale.replay.rate
  if (m.speaker === moments[i - 1]?.speaker || t < finale.replay.from) return
  strike(t, SPOKEN[m.speaker].note, 0.12, 0.6, SPOKEN[m.speaker].pan, 0.4)
})
// Each wipe lands on a chord with more notes than the last
finale?.wipes.forEach((w, i) => {
  sweep(w.from, w.to - w.from, 0.8)
  for (const midi of [50, 57, 62, 65, 69, 74, 77].slice(0, 3 + i * 3)) strike(w.to - 0.4, midi, 0.1, 1.4, 0.5, 0.3)
})

// Everything so far is music. During a gear-up it starts low, under the voices, and rises as they fade
const first = spec.segments[0]
/** 0 at normal speed, 1 at full speed. */
const geared = t => first.ramp ? Math.log(speedAt(first, t)) / Math.log(first.rate) : 1
if (first.ramp) for (const ch of [...dry, ...wet]) for (let i = 0; i < N; i++) ch[i] *= 0.25 + 0.75 * geared(i / SR)

// Reverb: a few feedback echoes per side with unrelated lengths, highs damped
for (const side of [0, 1]) {
  for (const ms of side ? [53.1, 67.7, 79.3, 97.9] : [50.3, 64.9, 83.7, 101.3]) {
    const d = Math.floor(ms / 1000 * SR)
    const buf = new Float32Array(d)
    let low = 0
    for (let i = 0; i < N; i++) {
      const out = buf[i % d]
      low += (out - low) * 0.35
      buf[i % d] = wet[side][i] + low * 0.8
      dry[side][i] += out * 0.12
    }
  }
}

/**
 * The voices, sped up without raising their pitch: short overlapping slices of the recording, each taken
 * from about where the footage is and nudged to line up with the slice before it (WSOLA).
 */
function voices(seg, seconds) {
  const begin = (seg.sourceStart ?? CLIP_START) - CLIP_START
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-ss', String(begin), '-i', 'assets/excerpt.mp4', '-vn', '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 2 ** 30 })
  const src = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
  const SIZE = 2048, HOP = SIZE / 2, REACH = 600
  const out = new Float32Array(Math.ceil(seconds * SR) + SIZE)
  let next = 0 // where the previous slice would carry on
  for (let o = 0; o < seconds * SR; o += HOP) {
    const want = Math.round(sourceAfter(seg, o / SR) * SR)
    let best = want, score = -Infinity
    for (let c = Math.max(0, want - REACH); c <= want + REACH; c += 4) {
      let dot = 0, power = 1e-6
      for (let i = 0; i < HOP; i += 4) { const a = src[c + i] || 0; dot += a * (src[next + i] || 0); power += a * a }
      if (dot / Math.sqrt(power) > score) { score = dot / Math.sqrt(power); best = c }
    }
    if (Math.abs(next - want) < 2) best = next // normal speed: leave the recording alone
    for (let i = 0; i < SIZE; i++) out[o + i] += (src[best + i] || 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / SIZE))
    next = best + HOP
  }
  return out
}
if (first.ramp) {
  const MURMUR = 0.07 // what is left of the voices at full speed
  const speech = voices(first, first.seconds)
  let loudest = 0
  for (const v of speech) loudest = Math.max(loudest, Math.abs(v))
  for (let i = 0; i < Math.min(N, first.seconds * SR); i++) {
    const t = i / SR
    const v = 0.6 * speech[i] / loudest * MURMUR ** geared(t) * Math.min(1, (first.seconds - t) / 1.5)
    dry[0][i] += v; dry[1][i] += v
  }
}

let peak = 0
for (const ch of dry) for (const v of ch) peak = Math.max(peak, Math.abs(v))
const pcm = new Int16Array(N * 2)
for (let i = 0; i < N; i++) {
  const fade = Math.min(1, i / SR, (N - i) / SR / 2)
  for (const side of [0, 1]) pcm[i * 2 + side] = dry[side][i] / peak * 0.7 * fade * 32767
}
const raw = `assets/sound-${spec.name}.raw`
const out = `assets/sound-${spec.name}.m4a`
writeFileSync(raw, pcm)
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 's16le', '-ar', String(SR), '-ac', '2', '-i', raw, '-c:a', 'aac', '-b:a', '160k', out])
rmSync(raw)
console.log(`${out}: ${total} s`)
