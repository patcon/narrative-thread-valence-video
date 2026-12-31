// Stages 100 valence traces from the four profiles (PLAN.md: no clustering in the draft).
// Each listener follows their profile's valence curve with their own sensitivity, lag and noise.
// Reads data/profiles.json, data/spans.json, data/thoughts-<persona>.json. Writes data/traces.json
import { readFileSync, writeFileSync } from 'node:fs'

const read = f => JSON.parse(readFileSync(f, 'utf8'))
const profiles = read('data/profiles.json')
const spans = read('data/spans.json')
const STEP = 1 // seconds between samples
const t0 = spans[0].start, t1 = spans.at(-1).end

function mulberry32(a) {
  return () => {
    a |= 0; a = a + 0x6D2B79F5 | 0
    let t = Math.imul(a ^ a >>> 15, 1 | a)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}
const rnd = mulberry32(11)
const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd())

const times = []
for (let t = t0; t <= t1; t += STEP) times.push(+t.toFixed(1))

const listeners = []
for (const p of profiles) {
  const val = new Map(read(`data/thoughts-${p.id}.json`).spans.map(s => [s.i, s.valence]))
  // The profile's curve: each span's valence held at the span's midpoint, joined linearly
  const keys = spans.map(s => ({ t: (s.start + s.end) / 2, v: val.get(s.i) }))
  const curve = t => {
    if (t <= keys[0].t) return keys[0].v
    for (let i = 1; i < keys.length; i++) {
      if (t <= keys[i].t) {
        const f = (t - keys[i - 1].t) / (keys[i].t - keys[i - 1].t)
        return keys[i - 1].v + (keys[i].v - keys[i - 1].v) * f
      }
    }
    return keys.at(-1).v
  }
  for (let n = 0; n < p.size; n++) {
    const flat = rnd() < 0.08 // a few listeners barely react
    const sensitivity = flat ? 0.15 : Math.min(1.6, Math.max(0.4, 1 + gauss() * 0.3))
    const lag = 1 + rnd() * 3
    const bias = gauss() * 0.12
    let drift = 0
    const trace = times.map(t => {
      drift = drift * 0.9 + gauss() * 0.06
      return +Math.max(-1, Math.min(1, curve(t - lag) * sensitivity + bias + drift)).toFixed(3)
    })
    listeners.push({ profile: p.id, sensitivity: +sensitivity.toFixed(2), lag: +lag.toFixed(1), trace })
  }
}

// Shuffle so file order says nothing about the planted profile
for (let i = listeners.length - 1; i > 0; i--) {
  const j = Math.floor(rnd() * (i + 1));
  [listeners[i], listeners[j]] = [listeners[j], listeners[i]]
}
listeners.forEach((l, i) => { l.id = i })

writeFileSync('data/traces.json', JSON.stringify({ start: t0, step: STEP, times, listeners }))
console.log(`${listeners.length} traces, ${times.length} samples each -> data/traces.json`)
