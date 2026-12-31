// The listener groups' thoughts as lanes of text streaming right to left, one colour per group.
// A thought comes in at the right edge about when it is thought. Higher thinking rates get more, smaller rows.
import followsTheData from '../../data/thoughts-follows-the-data.json'
import livesIt from '../../data/thoughts-lives-it.json'
import withHer from '../../data/thoughts-with-her.json'
import withHim from '../../data/thoughts-with-him.json'
import type { Thread } from './threadScene'

const GROUPS = [
  { id: 'with-her', colour: '#ff4da6', spans: withHer.spans },
  { id: 'with-him', colour: '#4de673', spans: withHim.spans },
  { id: 'follows-the-data', colour: '#a680ff', spans: followsTheData.spans },
  { id: 'lives-it', colour: '#f4f4f4', spans: livesIt.spans },
]
/** Rows per group and text size at each thinking rate. */
const STYLE: Record<number, { rows: number; size: number }> = {
  1: { rows: 1, size: 30 },
  4: { rows: 2, size: 21 },
  16: { rows: 4, size: 13.5 },
}
const W = 1920
/** Where the lanes end during the conversation, beside the spoken transcript. */
export const TICKER_LEFT = 780
const TOP = 748
const HEIGHT = 272
const GAP = 1.6 // space between thoughts, in ems
const SMOOTH = 12 // source seconds over which the speed is evened out

interface Row { texts: string[]; times: number[]; starts: number[]; width: number }

export interface TickerFrame {
  rate: number
  /** Source-video seconds. */
  source: number
  groups?: string[]
  /** Left edge of the lanes, and the part of the picture to paint. */
  left: number
  clip?: [number, number]
}

/** Fills `canvas`; call `clear` once per frame, then the returned `draw` for each set of lanes. */
export function createTicker(canvas: HTMLCanvasElement, threads: Thread[]) {
  canvas.width = W
  canvas.height = HEIGHT
  canvas.style.cssText = `position:absolute;left:0;top:${TOP}px;width:${W}px;height:${HEIGHT}px;z-index:2;pointer-events:none`
  const heading = document.createElement('div')
  heading.textContent = 'What the listener groups might be thinking (simulated)'
  heading.style.cssText = `position:absolute;left:0;top:${TOP - 34}px;z-index:2;color:#e9edf5;opacity:0.7;font:400 21px/30px Inter,sans-serif;pointer-events:none`
  canvas.after(heading)
  const ctx = canvas.getContext('2d')!
  const font = (size: number) => `500 ${size}px Inter, sans-serif`

  let cache = new Map<string, Row[]>()
  // Widths measured before Inter has loaded are wrong
  document.fonts.addEventListener('loadingdone', () => { cache = new Map() })
  const rowsFor = (group: typeof GROUPS[number], rate: number): Row[] => {
    const key = `${group.id}@${rate}`
    const known = cache.get(key)
    if (known) return known
    const { rows, size } = STYLE[rate]
    const points = threads.find(t => t.id === key)!.points
    ctx.font = font(size)
    const made = Array.from({ length: rows }, (): Row => ({ texts: [], times: [], starts: [], width: 0 }))
    points.forEach((p, i) => {
      const row = made[i % rows]
      const text = group.spans[Math.floor(i / rate)].thoughts[i % rate]
      row.texts.push(text)
      row.times.push(p.t)
      row.starts.push(row.width)
      row.width += ctx.measureText(text).width + GAP * size
    })
    cache.set(key, made)
    return made
  }

  /** How many px of a row have come in by source time s. */
  const entered = (row: Row, s: number): number => {
    const { times, starts, width } = row
    const n = times.length
    const step = (times[n - 1] - times[0]) / (n - 1)
    if (s <= times[0]) return 0
    let i = 0
    while (i < n - 1 && times[i + 1] <= s) i++
    const end = i < n - 1 ? starts[i + 1] : width
    const until = i < n - 1 ? times[i + 1] : times[i] + step
    return starts[i] + (end - starts[i]) * Math.min(1, (s - times[i]) / (until - times[i]))
  }
  const smooth = (row: Row, s: number) => {
    let sum = 0
    for (let k = -8; k <= 8; k++) sum += entered(row, s + k / 16 * SMOOTH)
    return sum / 17
  }

  return {
    clear() { ctx.clearRect(0, 0, W, HEIGHT) },
    draw({ rate, source, groups, left, clip = [0, W] }: TickerFrame) {
      heading.style.transform = `translateX(${Math.max(96, left + 70)}px)`
      const { size, rows } = STYLE[rate]
      const lane = HEIGHT / GROUPS.length / rows
      ctx.save()
      ctx.beginPath()
      ctx.rect(Math.max(left, clip[0]), 0, Math.max(0, clip[1] - Math.max(left, clip[0])), HEIGHT)
      ctx.clip()
      ctx.textBaseline = 'middle'
      GROUPS.forEach((group, g) => {
        if (groups && !groups.includes(group.id)) return
        const made = rowsFor(group, rate)
        ctx.font = font(size)
        // Fade each lane out towards its left end
        const fade = ctx.createLinearGradient(left, 0, left + 220, 0)
        fade.addColorStop(0, group.colour + '00')
        fade.addColorStop(1, group.colour + 'e0')
        ctx.fillStyle = fade
        made.forEach((row, r) => {
          const y = (g * rows + r + 0.5) * lane
          const head = smooth(row, source)
          row.texts.forEach((text, i) => {
            const x = W - head + row.starts[i]
            if (x < W && x > left - 2500) ctx.fillText(text, x, y)
          })
        })
      })
      ctx.restore()
    },
  }
}
