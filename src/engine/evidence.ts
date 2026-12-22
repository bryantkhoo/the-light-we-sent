import { practice } from '../data/practice'
export type Route = 'near' | 'middle' | 'far'
export const bands = ['A', 'B', 'C'] as const
export type Sample = number | null
export type Trace = readonly [Sample, Sample, Sample]
export const readings: Record<Route, readonly [Trace, Trace]> = {
  near: [
    [4, null, 1],
    [5, 4, 1],
  ],
  middle: [
    [4, 1, 1],
    [1, 1, 1],
  ],
  far: [
    [4, 3, null],
    [5, null, 1],
  ],
}
export const templates = { water: [true, true, false], other: [true, false, true] } as const
export const threshold = 3
export const detect = (n: Sample) => (n === null ? null : n >= threshold)
export type Finding = 'uncertain' | 'shared' | 'pair' | 'faded' | 'partial'
export const findingText: Record<Finding, string> = {
  uncertain: 'I need another measurement.',
  shared: 'A alone cannot identify the gas.',
  pair: 'Two bands fit the water pattern.',
  faded: 'The first feature did not repeat.',
  partial: 'A repeated. We missed B this time.',
}
export const letters: Record<Finding, string> = {
  uncertain: 'I can’t tell what is in the air yet. I’d like to take another reading.',
  shared: 'Several things could leave this mark. I would like to look again.',
  pair: 'There may be water in the air. I still cannot see a shore.',
  faded: 'The mark faded when I looked again. I’ve sent you both pictures.',
  partial: 'One mark came back. Part of the picture is still missing.',
}

export function supported(trace: Trace, previous?: Trace): Finding {
  if (detect(trace[0]) && detect(trace[1])) return 'pair'
  if (previous && detect(previous[0]) && detect(trace[0]) === false) return 'faded'
  if (previous && detect(previous[0]) && detect(trace[0]) && trace[1] === null) return 'partial'
  if (detect(trace[0]) && !detect(trace[1])) return 'shared'
  return 'uncertain'
}
export type Mark = 'match' | 'mismatch' | 'gap'
export function mark(sample: Sample, expected: boolean): Mark {
  return sample === null ? 'gap' : detect(sample) === expected ? 'match' : 'mismatch'
}
export interface Observation {
  id: string
  target: string
  year: number
  status: 'simulated'
  values: Trace
  finding: Finding
  prior?: string
  reference: keyof typeof templates
  marks: Mark[]
}
export function observe(
  target: string,
  year: number,
  values: Trace,
  finding: Finding,
  previous?: Observation,
  reference: keyof typeof templates = 'water',
): Observation {
  if (previous && (previous.target !== target || previous.year >= year))
    throw new Error('Incorrect evidence history')
  if (finding !== 'uncertain' && finding !== supported(values, previous?.values))
    throw new Error('Unsupported conclusion')
  return {
    id: target + '-spectrum-' + (previous ? '2' : '1'),
    status: 'simulated',
    target,
    year,
    values: [...values],
    finding,
    prior: previous?.id,
    reference,
    marks: values.map((v, i) => mark(v, templates[reference][i])),
  }
}

export function samples(gapped: boolean): Sample[] {
  return practice.flux.map((f, i) => (gapped && practice.gaps.some((g) => g === i) ? null : f))
}
export function phase(day: number, period: number, epoch = 1) {
  const cycles = (day - epoch) / period
  return cycles - Math.floor(cycles)
}
export const isDip = (flux: Sample) => flux !== null && flux < 1
export function circleDistance(p: number) {
  return Math.min(p, 1 - p)
}
export function evaluateFold(period: number, gapped: boolean, marked: number[]) {
  const series = samples(gapped)
  const linedUp = (day: number) => circleDistance(phase(day, period)) <= 0.011
  const dips = series.flatMap((f, i) => (isDip(f) ? [i] : []))
  const chosen = dips.filter((d) => marked.includes(d))
  const contradictions = series.flatMap((f, i) => (f === 1 && linedUp(i) ? [i] : []))
  const missed = dips.filter((d) => !linedUp(d))
  const accepted =
    chosen.length >= 2 &&
    Math.abs(period - 4) <= 0.02000001 &&
    !contradictions.length &&
    !missed.length
  const ambiguous = gapped && chosen.length >= 2 && marked.some((i) => series[i] === null)
  return { accepted, ambiguous, contradictions, missed, chosen }
}
