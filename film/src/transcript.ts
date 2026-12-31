// The spoken transcript as a scrolling panel: who is speaking, and their words, kept in step with the clip.
// Times are known per moment, not per word, so the scroll moves evenly through each moment.
import moments from '../../data/moments.json'

const CSS = `
#transcript { position: absolute; left: 96px; top: 756px; width: 640px; height: 256px; overflow: hidden; z-index: 3;
  font: 400 24px/32px Inter, sans-serif; color: #e9edf5;
  -webkit-mask-image: linear-gradient(transparent, #000 22%, #000 82%, transparent); mask-image: linear-gradient(transparent, #000 22%, #000 82%, transparent); }
#transcript .roll { position: relative; will-change: transform; }
#transcript .turn { position: relative; padding-left: 124px; margin-bottom: 12px; }
#transcript .who { position: absolute; left: 0; top: 0; font-weight: 700; font-size: 23px; color: var(--c); opacity: 0.4; }
#transcript .turn.now .who { opacity: 1; }
#transcript .said { border-left: 4px solid var(--c); padding-left: 14px; opacity: 0.55; }
#transcript .said.on { opacity: 1; }
`
const COLOUR: Record<string, string> = { Newman: '#ff8522', Peterson: '#40b3ff' }
/** Height in the panel, in px, where the words being spoken now sit. */
const READING_LINE = 150
/** Highest a speaker's name goes while their turn is still in view. */
const NAME_LINE = 52

/** Fills `panel` and returns a function that scrolls it to a source-video time. */
export function createTranscript(panel: HTMLElement) {
  const style = document.createElement('style')
  style.textContent = CSS
  document.head.append(style)

  const roll = document.createElement('div')
  roll.className = 'roll'
  const add = (parent: HTMLElement, cls: string, text = '') => {
    const el = document.createElement('div')
    el.className = cls
    el.textContent = text
    parent.append(el)
    return el
  }
  const turns: { box: HTMLElement; who: HTMLElement }[] = []
  const lines = moments.map((m, i) => {
    if (m.speaker !== moments[i - 1]?.speaker) {
      const box = add(roll, 'turn')
      box.style.setProperty('--c', COLOUR[m.speaker] ?? '#fff')
      turns.push({ box, who: add(box, 'who', m.speaker) })
    }
    const { box } = turns[turns.length - 1]
    return { box, el: add(box, 'said', m.text) }
  })
  panel.append(roll)

  return function scrollTo(source: number) {
    let y = 0
    let now = lines[0].box
    moments.forEach((m, i) => {
      const { box, el } = lines[i]
      const begun = source >= m.start
      el.classList.toggle('on', begun)
      if (begun) now = box
      if (begun) y = box.offsetTop + el.offsetTop + el.offsetHeight * Math.min(1, (source - m.start) / (m.end - m.start))
    })
    const shift = READING_LINE - y
    roll.style.transform = `translateY(${shift}px)`
    // A name stays in view for as long as its turn does
    for (const { box, who } of turns) {
      box.classList.toggle('now', box === now)
      const slide = Math.min(Math.max(0, NAME_LINE - box.offsetTop - shift), Math.max(0, box.offsetHeight - 32))
      who.style.transform = `translateY(${slide}px)`
    }
  }
}
