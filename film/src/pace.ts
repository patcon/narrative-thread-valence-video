// How fast a segment plays the source video: at one speed, or starting at 1x and gearing up to it.
// Shared by the scene and by the build scripts in tests/ (Node runs this file as it is).

export interface Paced {
  /** Source seconds per timeline second, once up to speed. */
  rate: number
  /** Play at 1x for `hold` timeline seconds, then speed up smoothly over `seconds`. */
  ramp?: { hold: number; seconds: number }
}

/** Playback speed at u timeline seconds into the segment. */
export function speedAt({ rate, ramp }: Paced, u: number): number {
  if (!ramp) return rate
  return rate ** Math.max(0, Math.min(1, (u - ramp.hold) / ramp.seconds))
}

/** Source seconds played after u timeline seconds. */
export function sourceAfter({ rate, ramp }: Paced, u: number): number {
  if (!ramp) return u * rate
  if (u <= ramp.hold) return u
  const k = Math.log(rate) / ramp.seconds
  const v = Math.min(u - ramp.hold, ramp.seconds)
  return ramp.hold + (Math.exp(k * v) - 1) / k + Math.max(0, u - ramp.hold - ramp.seconds) * rate
}

/** The inverse: timeline seconds until s source seconds have played. */
export function timeUntil(p: Paced, s: number): number {
  const { rate, ramp } = p
  if (!ramp) return s / rate
  if (s <= ramp.hold) return s
  const k = Math.log(rate) / ramp.seconds
  const geared = sourceAfter(p, ramp.hold + ramp.seconds)
  if (s >= geared) return ramp.hold + ramp.seconds + (s - geared) / rate
  return ramp.hold + Math.log(1 + (s - ramp.hold) * k) / k
}
