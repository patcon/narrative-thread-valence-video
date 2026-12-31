// Writes film/index.html for one test render, and keeps a copy in film/tests/.
// Usage (from film/): node tests/make.mjs tests/<name>.json
// Spec: { name, mode, note, bloom, segments: [{ seconds, sourceStart, rate, threads: [ids], label }] }
// A segment at rate 1 keeps the footage's sound; any other rate (up to 10) plays it muted.
import { readFileSync, writeFileSync } from 'node:fs'

const spec = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const CLIP_START = 291 // source seconds at the start of assets/excerpt.mp4
const PERSONAS = { 'with-her': 'With her', 'with-him': 'With him', 'follows-the-data': 'Left, but follows the data', 'lives-it': 'Lives it' }

let at = 0
const segments = spec.segments.map(s => {
  const seg = { from: at, to: at + s.seconds, sourceStart: s.sourceStart ?? CLIP_START, rate: s.rate, threads: s.threads, label: s.label ?? '' }
  at += s.seconds
  return seg
})
const total = at
const personas = [...new Set(segments.flatMap(s => s.threads).filter(id => id.includes('@')).map(id => id.split('@')[0]))]

const videos = segments.map((s, i) => `
      <video id="footage-${i}" class="clip footage" src="assets/excerpt.mp4" data-start="${s.from}" data-duration="${s.to - s.from}" data-media-start="${s.sourceStart - CLIP_START}" data-track-index="1" ${s.rate === 1 ? 'data-has-audio="true"' : `muted data-playback-rate="${s.rate}"`} playsinline></video>`).join('')
const labels = segments.filter(s => s.label).map((s, i) => `
      <div id="label-${i}" class="clip label" data-start="${s.from}" data-duration="${s.to - s.from}" data-track-index="4">${s.label}</div>`).join('')

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      :root { --ground: #05060a; --ink: #e9edf5; }
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1920px; height: 1080px; overflow: hidden; background: var(--ground); }
      #thread-canvas { position: absolute; inset: 0; width: 1920px; height: 1080px; }
      .footage { position: absolute; left: 96px; top: 594px; width: 640px; height: 360px; border-radius: 10px; z-index: 2; }
      #note { position: absolute; right: 96px; top: 64px; z-index: 3; color: var(--ink); opacity: 0.7; font-family: Inter, sans-serif; font-size: 28px; font-weight: 400; text-align: right; }
      .label { position: absolute; right: 96px; top: 116px; z-index: 3; color: var(--ink); font-family: Inter, sans-serif; font-size: 44px; font-weight: 700; text-align: right; }
      #legend { position: absolute; left: 96px; top: 64px; z-index: 3; color: var(--ink); font-family: Inter, sans-serif; font-size: 28px; font-weight: 400; display: flex; flex-direction: column; gap: 10px; }
      #legend span::before { content: ""; display: inline-block; width: 18px; height: 18px; border-radius: 50%; margin-right: 12px; background: var(--c); }
      #legend .gap { height: 10px; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-fps="25" data-width="1920" data-height="1080">
      <canvas id="thread-canvas" width="1920" height="1080"></canvas>${videos}
      <div id="legend" class="clip" data-start="0" data-duration="${total}" data-track-index="2">
        <span style="--c: #ffa033">Newman</span>
        <span style="--c: #40b3ff">Peterson</span>
        ${personas.length ? '<div class="gap"></div>' : ''}
        ${personas.map(p => `<span style="--c: ${{ 'with-her': '#ff4da6', 'with-him': '#4de673', 'follows-the-data': '#a680ff', 'lives-it': '#ffe64d' }[p]}">${PERSONAS[p]}</span>`).join('\n        ')}
      </div>
      <div id="note" class="clip" data-start="0" data-duration="${total}" data-track-index="3">${spec.note}</div>${labels}
    </div>
    <script src="lib/data-threads-${spec.mode}.js"></script>
    <script>window.__CFG = ${JSON.stringify({ segments, bloom: spec.bloom ?? 0.5 })};</script>
    <script src="lib/threads.js"></script>
    <script>
      const tl = gsap.timeline({ paused: true });
      window.__timelines["main"] = tl;
      tl.seek(0);
    </script>
  </body>
</html>
`
writeFileSync('index.html', html)
writeFileSync(`tests/${spec.name}.index.html`, html)
console.log(`${spec.name}: ${total} s, ${segments.length} segment(s)`)
