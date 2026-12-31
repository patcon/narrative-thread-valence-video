// Timing of the closing wipe, shared by make.mjs (picture) and sound.mjs (sound).
// Spec: "finale": { "stages": [{ "rate": 1, "inner": 0.25 }, ...], "label": "..." }
import { sourceAfter } from '../src/pace.ts'

export const PERSONA_IDS = ['with-her', 'with-him', 'follows-the-data', 'lives-it']
const INTRO = 2.5 // glide to the centre and rest on the first stage
const WIPE = 4.5
const HOLD = 2
const OUTRO = 2 // extra rest on the last stage
const SETTLE = 1.2 // stillness at the very end

/** The finale starting at timeline second `from`, or null when the spec has none. */
export function finaleOf(spec, from) {
  if (!spec.finale) return null
  const stages = spec.finale.stages.map(s => ({ ...s, threads: ['spoken', ...PERSONA_IDS.map(p => `${p}@${s.rate}`)] }))
  const wipes = stages.slice(1).map((_, i) => ({ from: from + INTRO + i * (WIPE + HOLD), to: from + INTRO + i * (WIPE + HOLD) + WIPE }))
  const to = wipes[wipes.length - 1].to + HOLD + OUTRO
  // While the line sweeps, the last stretch of the conversation is replayed at the pace it had.
  // The intro rewinds to where that stretch starts.
  const last = spec.segments[spec.segments.length - 1]
  const end = (last.sourceStart ?? 291) + sourceAfter(last, last.seconds)
  const replay = { from: from + INTRO, to: to - SETTLE, rate: last.rate, start: end - (to - SETTLE - from - INTRO) * last.rate, end }
  return { from, to, label: spec.finale.label ?? '', stages, wipes, replay }
}
