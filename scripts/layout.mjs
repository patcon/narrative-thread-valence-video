// Fixed layout: fit UMAP once on every point of every thread, to be revealed over time.
// Usage: node scripts/layout.mjs [stream|alone]
// Reads data/embeddings-<mode>.json, writes data/layout-fixed-<mode>.json
// and film/lib/data-threads-<mode>.js (the same data as a script, since scenes must not fetch).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { UMAP } from 'umap-js'

const mode = process.argv[2] ?? 'stream'
const { threads, model } = JSON.parse(readFileSync(`data/embeddings-${mode}.json`, 'utf8'))

// Seeded so the layout is the same on every run
function mulberry32(a) {
  return () => {
    a |= 0; a = a + 0x6D2B79F5 | 0
    let t = Math.imul(a ^ a >>> 15, 1 | a)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}
const cosine = (a, b) => { let d = 0; for (let i = 0; i < a.length; i++) d += a[i] * b[i]; return 1 - d }

const all = threads.flatMap(t => t.vectors)
const umap = new UMAP({
  nComponents: 3,
  nNeighbors: Math.min(15, all.length - 1),
  minDist: 0.25,
  distanceFn: cosine,
  random: mulberry32(7),
})
const xyz = umap.fit(all)

// Centre on the mean and scale so the farthest point sits at radius 2
const c = [0, 0, 0]
for (const p of xyz) for (let d = 0; d < 3; d++) c[d] += p[d] / xyz.length
let r = 0
for (const p of xyz) r = Math.max(r, Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]))

let k = 0
const out = {
  model, mode, layout: 'fixed',
  threads: threads.map(t => ({
    id: t.id, kind: t.kind, persona: t.persona, rate: t.rate,
    points: t.points.map(p => {
      const q = xyz[k++]
      return { t: +p.t.toFixed(2), speaker: p.speaker, pos: q.map((v, d) => +((v - c[d]) * 2 / r).toFixed(4)) }
    }),
  })),
}
writeFileSync(`data/layout-fixed-${mode}.json`, JSON.stringify(out))
mkdirSync('film/lib', { recursive: true })
writeFileSync(`film/lib/data-threads-${mode}.js`, `window.__THREADS = ${JSON.stringify(out)};\n`)
console.log(`${xyz.length} points in ${threads.length} threads -> data/layout-fixed-${mode}.json`)
