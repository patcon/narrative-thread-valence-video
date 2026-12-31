// The closing wipe: a glowing line sweeps across the finished threads, uncovering the next thinking rate.
import { W, H, type Frame, type Thread } from './threadScene'
import { TICKER_LEFT, type createTicker } from './ticker'

export interface Finale {
  from: number
  to: number
  stages: { rate: number; inner: number; threads: string[] }[]
  /** wipes[i] uncovers stages[i + 1]. */
  wipes: { from: number; to: number }[]
  /** Timeline seconds over which source time runs from `start` to `end` again; the intro rewinds to `start`. */
  replay: { from: number; to: number; rate: number; start: number; end: number }
}

const CSS = `
#wipe-canvas { position: absolute; inset: 0; width: ${W}px; height: ${H}px; z-index: 1; }
#wipe-line { position: absolute; left: -60px; top: 180px; width: 120px; height: 860px; z-index: 2; opacity: 0;
  background: linear-gradient(90deg, transparent 49.2%, #fff 49.2%, #fff 50.8%, transparent 50.8%), radial-gradient(closest-side, rgba(170, 205, 255, 0.4), transparent);
  -webkit-mask-image: linear-gradient(transparent, #000 20%); mask-image: linear-gradient(transparent, #000 20%); }
#stages { position: absolute; right: 96px; top: 290px; z-index: 3; display: flex; flex-direction: column; gap: 36px; opacity: 0; color: #e9edf5; font-family: Inter, sans-serif; text-align: right; }
#stages b { display: block; font-size: 52px; line-height: 60px; }
#stages span { font-size: 25px; }
`
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const ease = (x: number) => { const c = clamp(x); return c * c * (3 - 2 * c) }

/** Returns a function that draws the finale at timeline time t, in a layer hidden until then. */
export function createWipe(root: HTMLElement, gl: HTMLCanvasElement, draw: (f: Frame) => void, ticker: ReturnType<typeof createTicker>, finale: Finale, threads: Thread[]) {
  const style = document.createElement('style')
  style.textContent = CSS
  document.head.append(style)
  const add = <K extends 'div' | 'canvas'>(tag: K, id: string) => {
    const el = document.createElement(tag)
    el.id = id
    root.append(el)
    return el
  }
  const cover = add('canvas', 'wipe-canvas')
  cover.width = W
  cover.height = H
  const ctx = cover.getContext('2d')!
  const line = add('div', 'wipe-line')
  const strip = add('div', 'stages')
  const marks = finale.stages.map(s => {
    const mark = document.createElement('div')
    const thoughts = threads.filter(t => t.kind === 'inner' && s.threads.includes(t.id)).reduce((n, t) => n + t.points.length, 0)
    mark.innerHTML = `<b>${s.rate}×</b><span>${thoughts.toLocaleString('en')} simulated thoughts</span>`
    strip.append(mark)
    return mark
  })

  return function drawWipe(t: number, base: Omit<Frame, 'threads'>) {
    ctx.clearRect(0, 0, W, H)
    const intro = ease((t - finale.from) / 2)
    strip.style.opacity = String(intro)
    line.style.opacity = '0'
    const { replay } = finale
    // Past the end, source time runs on so the last sparkles settle
    const source = t < replay.from
      ? replay.end + (replay.start - replay.end) * ease((t - finale.from) / (replay.from - finale.from))
      : replay.start + (t - replay.from) * replay.rate
    const frame = { ...base, source, centre: intro }
    const show = (i: number) => draw({ ...frame, threads: finale.stages[i].threads, inner: finale.stages[i].inner })

    const done = finale.wipes.filter(w => t >= w.to).length
    const wipe = finale.wipes[done]
    const lanes = (i: number, clip?: [number, number]) =>
      ticker.draw({ rate: finale.stages[i].rate, source, left: TICKER_LEFT * (1 - intro) - 220 * intro, clip })
    const raw = wipe ? clamp((t - wipe.from) / (wipe.to - wipe.from)) : 0
    marks.forEach((m, i) => { m.style.opacity = String(i === 0 ? 1 : 0.25 + 0.75 * (i <= done ? 1 : i === done + 1 ? ease(raw) : 0)) })

    if (raw > 0) {
      // Left of the line: the next stage, copied over the current one
      const x = Math.max(1, W * ease(raw))
      show(done + 1)
      ctx.drawImage(gl, 0, 0, x, H, 0, 0, x, H)
      lanes(done + 1, [0, x])
      lanes(done, [x, W])
      line.style.transform = `translateX(${x}px)`
      line.style.opacity = String(Math.min(1, raw * 8, (1 - raw) * 8))
    } else lanes(done)
    show(done)
  }
}
