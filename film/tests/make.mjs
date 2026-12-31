// Writes film/index.html for one test render, and keeps a copy in film/tests/.
// Usage (from film/): node tests/make.mjs tests/<name>.json
// Spec: { name, mode, note, bloom, inner, camera, segments: [{ seconds, sourceStart, rate, threads: [ids], label, inner, camera }] }
// `inner` is the opacity of the inner narratives (0-1). `camera` is what viewer.html's "Copy camera" gives.
// Both can be set for the whole spec or for one segment.
// Run tests/sound.mjs on the same spec first if the render should have sound of its own.
// A segment at rate 1 keeps the footage's sound; any other rate (up to 10) plays it muted.
import { finaleOf } from './finale.mjs'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const spec = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const CLIP_START = 291 // source seconds at the start of assets/excerpt.mp4
const PERSONAS = Object.fromEntries(JSON.parse(readFileSync('../data/profiles.json', 'utf8')).map(p => [p.id, p.name]))

let at = 0
const segments = spec.segments.map(s => {
  const seg = { from: at, to: at + s.seconds, sourceStart: s.sourceStart ?? CLIP_START, rate: s.rate, ramp: s.ramp, threads: s.threads, label: s.label ?? '', inner: s.inner ?? spec.inner, camera: s.camera ?? spec.camera }
  at += s.seconds
  return seg
})
const talkEnd = at
const finale = finaleOf(spec, talkEnd) // see finale.mjs
const total = finale?.to ?? talkEnd
const personas = [...new Set(segments.flatMap(s => s.threads).filter(id => id.includes('@')).map(id => id.split('@')[0]))]

// A gear-up is baked into its own file by footage.mjs
const videos = segments.map((s, i) => s.ramp ? `
      <video id="footage-${i}" class="clip footage" src="assets/footage-${spec.name}.mp4" data-start="${s.from}" data-duration="${s.to - s.from}" data-track-index="1" muted playsinline></video>
      <div id="speed" class="clip" data-start="${s.from}" data-duration="${s.to - s.from}" data-track-index="7">1×</div>` : `
      <video id="footage-${i}" class="clip footage" src="assets/excerpt.mp4" data-start="${s.from}" data-duration="${s.to - s.from}" data-media-start="${s.sourceStart - CLIP_START}" data-track-index="1" ${s.rate === 1 ? 'data-has-audio="true"' : `muted data-playback-rate="${s.rate}"`} playsinline></video>`).join('')
const labels = segments.filter(s => s.label).map((s, i) => `
      <div id="label-${i}" class="clip label" data-start="${s.from}" data-duration="${s.to - s.from}" data-track-index="4">${s.label}</div>`).join('')

const soundFile = `assets/sound-${spec.name}.m4a`
const sound = existsSync(soundFile) ? `
      <audio id="sound" src="${soundFile}" data-start="0" data-duration="${total}" data-track-index="6" data-volume="0.8"></audio>` : ''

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
      .footage { position: absolute; left: 96px; top: 356px; width: 640px; height: 360px; border-radius: 10px; z-index: 2; }
      #note { position: absolute; right: 96px; top: 64px; z-index: 3; color: var(--ink); opacity: 0.7; font-family: Inter, sans-serif; font-size: 28px; font-weight: 400; text-align: right; }
      #speed { position: absolute; left: 636px; top: 372px; width: 84px; height: 44px; border-radius: 8px; z-index: 3; background: rgba(5, 6, 10, 0.8); color: var(--ink); font: 700 26px/44px Inter, sans-serif; text-align: center; }
      .label { position: absolute; right: 96px; top: 116px; z-index: 3; color: var(--ink); font-family: Inter, sans-serif; font-size: 44px; font-weight: 700; text-align: right; }
      #legend { position: absolute; left: 96px; top: 64px; z-index: 3; color: var(--ink); font-family: Inter, sans-serif; font-size: 25px; line-height: 30px; font-weight: 400; display: flex; flex-direction: column; gap: 6px; }
      #legend span::before { content: ""; display: inline-block; width: 18px; height: 18px; border-radius: 50%; margin-right: 12px; background: var(--c); }
      #legend .head { font-size: 21px; opacity: 0.7; }
      #legend .row { display: flex; gap: 32px; }
      #legend .gap { height: 6px; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-fps="25" data-width="1920" data-height="1080">
      <canvas id="thread-canvas" width="1920" height="1080"></canvas>
      <canvas id="ticker"></canvas>${videos}
      <div id="transcript" class="clip" data-start="0" data-duration="${talkEnd}" data-track-index="5"></div>${finale ? `
      <div id="wipe-layer" hidden></div>
      <div id="label-finale" class="clip label" data-start="${finale.from}" data-duration="${finale.to - finale.from}" data-track-index="4">${finale.label}</div>` : ''}${sound}
      <div id="legend" class="clip" data-start="0" data-duration="${total}" data-track-index="2">
        <div class="head">Spoken narrative</div>
        <div class="row"><span style="--c: #ff8522">Newman</span><span style="--c: #40b3ff">Peterson</span></div>
        ${personas.length ? '<div class="gap"></div><div class="head">Inner thoughts of listener groups (simulated)</div>' : ''}
        ${personas.map(p => `<span style="--c: ${{ 'with-her': '#ff4da6', 'with-him': '#4de673', 'follows-the-data': '#a680ff', 'lives-it': '#f4f4f4' }[p]}">${PERSONAS[p]}</span>`).join('\n        ')}
      </div>
      <div id="note" class="clip" data-start="0" data-duration="${talkEnd}" data-track-index="3">${spec.note}</div>${labels}
    </div>
    <script src="lib/data-threads-${spec.mode}.js"></script>
    <script>window.__CFG = ${JSON.stringify({ segments, bloom: spec.bloom ?? 0.5, finale })};</script>
    <script src="lib/threads.js"></script>
    <script>
      const tl = gsap.timeline({ paused: true });
      window.__timelines["main"] = tl;
${finale ? `      tl.to('#footage-${segments.length - 1}, #speed', { opacity: 0, duration: 1, ease: 'none' }, ${talkEnd - 1});
` : ''}      tl.seek(0);
    </script>
  </body>
</html>
`
writeFileSync('index.html', html)
writeFileSync(`tests/${spec.name}.index.html`, html)
console.log(`${spec.name}: ${total} s, ${segments.length} segment(s)`)
