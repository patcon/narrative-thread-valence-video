// Writes assets/footage-<name>.mp4: the footage with its gear-up baked in, silent (HyperFrames plays a clip
// at one speed only). Run it before make.mjs for a spec with a `ramp`.
// Usage (from film/): node tests/footage.mjs tests/<name>.json
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { sourceAfter } from '../src/pace.ts'

const spec = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const [seg] = spec.segments
if (spec.segments.length !== 1 || !seg.ramp) throw new Error('footage.mjs needs a spec with one segment that has a ramp')
const { hold, seconds } = seg.ramp
const k = Math.log(seg.rate) / seconds
const geared = sourceAfter(seg, hold + seconds)
// timeUntil() from pace.ts, as an ffmpeg expression
const pts = `if(lt(T,${hold}),T,if(lt(T,${geared}),${hold}+log(1+(T-${hold})*${k})/${k},${hold + seconds}+(T-${geared})/${seg.rate}))/TB`
const out = `assets/footage-${spec.name}.mp4`
execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String((seg.sourceStart ?? 291) - 291), '-i', 'assets/excerpt.mp4', '-an',
  '-vf', `scale=1280:-2,setpts='${pts}',fps=25`, '-t', String(seg.seconds), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-g', '25', '-pix_fmt', 'yuv420p', out])
console.log(out)
