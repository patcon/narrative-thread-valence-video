// Embeds every narrative: the spoken one, and each persona's inner narrative at each thinking rate.
// Usage: node scripts/embed.mjs [stream|alone]
//   stream: each point is embedded with a trailing window of its own narrative (a linear stream)
//   alone:  each spoken moment or thought is embedded by itself (as egregorigami does)
// Reads data/moments.json, data/spans.json, data/profiles.json, data/thoughts-<persona>.json
// Writes data/embeddings-<mode>.json
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { pipeline } from '@huggingface/transformers'

const MODEL = 'Xenova/all-MiniLM-L12-v2'
const WINDOW_WORDS = 40
const STRIDE_WORDS = 8
export const RATES = [1, 4, 16]

const mode = process.argv[2] ?? 'stream'
const read = f => JSON.parse(readFileSync(f, 'utf8'))
const moments = read('data/moments.json')
const spans = read('data/spans.json')
const profiles = read('data/profiles.json')

const splitWords = s => s.split(/\s+/).filter(Boolean)
const tail = (words, end) => words.slice(Math.max(0, end - WINDOW_WORDS), end).join(' ')

const threads = []

// Spoken narrative
{
  const words = []
  for (const m of moments) {
    const ws = splitWords(m.text)
    ws.forEach((w, k) => words.push({ w, speaker: m.speaker, t: m.start + (m.end - m.start) * (k + 1) / ws.length }))
  }
  let points
  if (mode === 'alone') {
    points = moments.map(m => ({ t: m.end, speaker: m.speaker, text: m.text }))
  } else {
    points = []
    for (let e = STRIDE_WORDS; ; e += STRIDE_WORDS) {
      const end = Math.min(e, words.length)
      const last = words[end - 1]
      points.push({ t: last.t, speaker: last.speaker, text: tail(words.map(x => x.w), end) })
      if (end === words.length) break
    }
  }
  threads.push({ id: 'spoken', kind: 'spoken', points })
}

// Inner narratives: rate r uses the first r thoughts of each span, spread evenly across the span
for (const p of profiles) {
  const file = `data/thoughts-${p.id}.json`
  if (!existsSync(file)) { console.warn(`missing ${file}, skipped`); continue }
  const byspan = new Map(read(file).spans.map(s => [s.i, s]))
  for (const rate of RATES) {
    const points = []
    const stream = []
    for (const s of spans) {
      const thoughts = byspan.get(s.i).thoughts.slice(0, rate)
      thoughts.forEach((th, k) => {
        stream.push(...splitWords(th))
        points.push({
          t: s.start + (s.end - s.start) * (k + 1) / thoughts.length,
          span: s.i,
          text: mode === 'alone' ? th : tail(stream, stream.length),
          thought: th,
        })
      })
    }
    threads.push({ id: `${p.id}@${rate}`, kind: 'inner', persona: p.id, rate, points })
  }
}

const embed = await pipeline('feature-extraction', MODEL, { dtype: 'fp32' })
const BATCH = 32
for (const th of threads) {
  th.vectors = []
  for (let i = 0; i < th.points.length; i += BATCH) {
    const out = await embed(th.points.slice(i, i + BATCH).map(p => p.text), { pooling: 'mean', normalize: true })
    for (const row of out.tolist()) th.vectors.push(row.map(x => +x.toFixed(5)))
  }
  console.log(`${th.id}: ${th.points.length} points`)
}

writeFileSync(`data/embeddings-${mode}.json`, JSON.stringify({ model: MODEL, mode, window: WINDOW_WORDS, stride: STRIDE_WORDS, threads }))
