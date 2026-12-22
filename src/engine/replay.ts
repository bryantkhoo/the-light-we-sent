import { archive, type Campaign } from './campaign'
import { BIRTH, distance, position, voyage, waveRadius, type Signal } from './clock'

export type Moment = 'drawn' | 'caught' | 'sent' | 'opened' | 'answer' | 'news'
type Stop = { id: Moment; year: number }

// This is a retrospective. A bulletin still on its way to Lumen cannot leave a trace here.
export function correspondence(run: Campaign) {
  if (!run.report || !run.reply) return
  const signals = archive(run)
  const drawing = signals.find((item) => item.id === 'drawing')
  const answer = signals.find((item) => item.id === 'reply')
  if (!drawing || !answer) return
  const bulletin = signals.find((item) => item.id === 'bulletin')
  const { path, arrival } = voyage(run.target.ly)
  const stops: Stop[] = [{ id: 'drawn', year: drawing.emission }]
  // Some routes allow sending immediately on interception. Give a single instant one stop.
  if (drawing.reception < run.report.recorded) stops.push({ id: 'caught', year: drawing.reception })
  stops.push(
    { id: 'sent', year: run.report.recorded },
    { id: 'opened', year: run.report.reaches },
    { id: 'answer', year: answer.reception },
  )
  if (bulletin) stops.push({ id: 'news', year: bulletin.reception })
  stops.sort((a, b) => a.year - b.year)
  return {
    start: drawing.emission,
    end: run.year,
    signals,
    stops,
    path,
    arrival,
    ly: run.target.ly,
    drawing,
    answer,
  }
}

export type Correspondence = NonNullable<ReturnType<typeof correspondence>>

// A straight ray on a distance–time diagram. Stop at the receiver, including during cruise.
export function ray(signal: Signal, year: number) {
  const at = Math.min(year, signal.reception)
  const radius = waveRadius(signal, at)
  if (radius === null) return
  const from = distance(signal.from)
  const to = signal.id === 'report' ? Math.max(0, from - radius) : radius
  return { from, to, at, moving: at < signal.reception }
}

// Keep one slope while moving. Stop briefly at a letter if another would
// replace it too soon to read (just 0.19 years between two events at GJ 876 b).
export function replayYear(
  { start, end, stops }: Pick<Correspondence, 'start' | 'end' | 'stops'>,
  from: number,
  elapsedMs: number,
) {
  const msPerYear = 18_000 / (end - start)
  let remaining = Math.max(0, elapsedMs)
  for (let i = 0; i < stops.length - 1; i++) {
    const current = stops[i].year
    if (current < from) continue
    const enter = (current - from) * msPerYear
    if (remaining < enter) break
    const travel = (stops[i + 1].year - current) * msPerYear
    const hold = Math.max(0, 4500 - travel)
    if (remaining < enter + hold) return current
    remaining -= hold
  }
  return Math.min(end, from + remaining / msPerYear)
}

export function momentAt(history: Correspondence, requested: number) {
  const year = Math.min(history.end, Math.max(history.start, requested))
  const index = history.stops.findLastIndex((s) => s.year <= year)
  const at = distance(position(history.path, year))
  return {
    year,
    at,
    earthLight: year - at,
    age: Math.floor(year - BIRTH),
    index,
    stop: history.stops[index],
    next: history.stops[index + 1],
    previous: history.stops[history.stops[index].year < year ? index : index - 1],
  }
}
