import product from '../data/r001/kepler.json' with { type: 'json' }
import { circleDistance, phase } from './evidence'
export const kepler = product
export function normalise(data: {
  samples: (number | null)[][]
  time: string
  bjd: number
  unit: string
}) {
  if (data.time !== 'TDB' || data.bjd !== 2454833 || data.unit !== 'e-/s')
    throw new Error('Unknown Kepler time or flux units')
  const list = data.samples
    .map(([t, f, e, q], i) => {
      if (t === null || !Number.isFinite(t) || q === null || !Number.isInteger(q) || q < 0)
        throw new Error('Invalid Kepler cadence ' + i)
      const valid =
        q === 0 && f !== null && e !== null && e >= 0 && Number.isFinite(f) && Number.isFinite(e)
      return { t, f, e, q, valid, i }
    })
    .sort((a, b) => a.t - b.t)
  const valid = list
    .filter((s) => s.valid)
    .map((s) => s.f!)
    .sort((a, b) => a - b)
  const mid = Math.floor(valid.length / 2)
  const median = valid.length % 2 ? valid[mid] : (valid[mid - 1] + valid[mid]) / 2
  if (!valid.length || median <= 0) throw new Error('No positive Kepler reference')
  const samples = list.map((s) => ({
    ...s,
    flux: s.valid ? s.f! / median : null,
    error: s.valid ? s.e! / median : null,
  }))
  return { samples, median }
}
export const { samples: photometry, median } = normalise(kepler)

// A visual exercise on this reviewed 9.7-day segment. Deliberately no interpolation.
// Cluster significant low points, allowing one masked cadence inside an event.
export function centres() {
  const groups: (typeof photometry)[] = []
  for (const s of photometry) {
    if (s.flux === null || s.flux >= 0.995) continue
    const last = groups.at(-1)
    if (!last || s.t - last.at(-1)!.t > 2.1 * kepler.dt) groups.push([s])
    else last.push(s)
  }
  return groups.map((g) => {
    const sum = g.reduce((s, item) => s + 1 - item.flux!, 0)
    const t = g.reduce((s, item) => s + item.t * (1 - item.flux!), 0) / sum
    return { t, rows: g.map((item) => item.i) }
  })
}
export const dips = centres()
// Selected events are consecutive or separated by a known count of intervals.
// The trial still has to fit every event, including the ones the player skipped.
export function measureSpacing(a: number, b: number) {
  if (a === b || !dips[a] || !dips[b]) throw new Error('Choose two different dips')
  return Math.round(((dips[b].t - dips[a].t) / (b - a)) * 100) / 100
}
export const alignKepler = () => measureSpacing(0, dips.length - 1)
export function alignedDipCount(period: number) {
  return dips.filter(
    (d, i) =>
      Math.round((d.t - dips[0].t) / period) === i &&
      circleDistance(phase(d.t, period, dips[0].t)) < 0.032,
  ).length
}
export function fitsKepler(period: number) {
  return period >= 1 && period <= 5 && dips.length === 4 && alignedDipCount(period) === dips.length
}
