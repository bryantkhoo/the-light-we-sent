/**
 * Distances in light-years, Earth years, c = 1. Full precision internally.
 * All three message types share these functions, including their replays.
 */
export const LAUNCH = 2200
export const CRUISE = 0.2
export const BIRTH = 2242
export const DRAWING = 2248
export const PIER = 2276
export const WINDOW = 8

export type Vec = readonly [number, number, number]
export const origin: Vec = [0, 0, 0]
export interface Stop {
  year: number
  position: Vec
}
export type Path = readonly [Stop, ...Stop[]]
export type SignalId = 'drawing' | 'report' | 'reply' | 'bulletin'
export interface Signal {
  id: SignalId
  from: Vec
  emission: number
  reception: number
}

export function distance(a: Vec, b: Vec = origin) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
}

function interpolate(a: Vec, b: Vec, t: number): Vec {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}

// Wait at the first and last stops before and after cruise.
export function position(path: Path, year: number): Vec {
  let start = path[0]
  if (year <= start.year) return start.position
  for (let i = 1; i < path.length; i++) {
    const end = path[i]
    if (year < end.year)
      return interpolate(
        start.position,
        end.position,
        (year - start.year) / (end.year - start.year),
      )
    start = end
  }
  return start.position
}

export function intercept(from: Vec, emission: number, path: Path) {
  // On every subluminal segment, distance minus light travel decreases strictly.
  let lo = emission
  for (let i = 0; i < path.length; i++) {
    const stop = path[i]
    if (i > 0 && stop.year - path[i - 1].year <= distance(stop.position, path[i - 1].position))
      throw new Error('The itinerary must move forward in time below light speed.')
    if (stop.year <= lo) continue
    let hi = stop.year
    const gap = distance(from, stop.position) - (hi - emission)
    if (gap > 1e-10) {
      lo = hi
      continue
    }
    if (Math.abs(gap) <= 1e-10) return hi
    for (let k = 0; k < 56; k++) {
      const mid = (lo + hi) / 2
      if (distance(from, position(path, mid)) > mid - emission) lo = mid
      else hi = mid
    }
    return hi
  }
  return emission + distance(from, path[path.length - 1].position)
}

export const waveRadius = (signal: Signal, year: number) =>
  year < signal.emission ? null : year - signal.emission

export function voyage(ly: number) {
  if (!Number.isFinite(ly) || ly <= 0) throw new Error('Missing destination distance')
  // All First Light journeys are radial. Chart x is distance along the chosen ray.
  const arrival = LAUNCH + ly / CRUISE
  const path: Path = [
    { year: LAUNCH, position: origin },
    { year: arrival, position: [ly, 0, 0] },
  ]
  const drawing = intercept(origin, DRAWING, path)
  return { arrival, path, drawing, ready: Math.max(drawing, arrival) }
}

export function transmissions(path: Path, sent?: number): Signal[] {
  const inbound = (id: SignalId, emission: number) => ({
    id,
    from: origin,
    emission,
    reception: intercept(origin, emission, path),
  })
  const records: Signal[] = [inbound('drawing', DRAWING), inbound('bulletin', PIER)]
  if (sent !== undefined) {
    // The wave detaches from its moving source at emission.
    const from = position(path, sent)
    const reception = sent + distance(from)
    records.push({ id: 'report', from, emission: sent, reception }, inbound('reply', reception))
  }
  return records.sort((a, b) => a.reception - b.reception || a.id.localeCompare(b.id))
}

export function preview(ly: number, wait: boolean) {
  const { ready, path } = voyage(ly)
  const sent = ready + (wait ? WINDOW : 0)
  const signals = transmissions(path, sent)
  return {
    sent,
    earth: signals.find((s) => s.id === 'report')!.reception,
    returned: signals.find((s) => s.id === 'reply')!.reception,
  }
}

export function rail(year: number) {
  return year < PIER ? 'iron' : 'timber'
}
export function knownSignals(path: Path, year: number, sent?: number) {
  return transmissions(path, sent).filter((s) =>
    s.id === 'report' ? s.emission <= year : s.reception <= year,
  )
}
export function date(year: number) {
  return Number(year.toFixed(2)).toString()
}
