import { fitsKepler, kepler } from './kepler'
import { buildModel, type Model } from './worlds'
import { planets, destination, manifest } from '../data/catalogue'
import { BIRTH, DRAWING, LAUNCH, date, knownSignals, preview, rail, voyage } from './clock'
import {
  bands,
  evaluateFold,
  letters,
  mark,
  observe,
  readings,
  templates,
  type Finding,
  type Mark,
  type Observation,
  type Route,
} from './evidence'

export interface Target {
  id: string
  name: string
  host: string
  ly: number
  route: Route
}
export const fixture: Target = {
  id: 'test-12',
  name: 'Meridian b',
  host: 'Meridian',
  ly: 12,
  route: 'middle',
}

export const memoryLines = {
  sound: ['What does your ocean sound like?', 'Will you let me hear the water where you live?'],
} as const
export type Memory = keyof typeof memoryLines
export const question =
  'I’m six. My teacher says there might be a whole planet covered in water. Could you send me a picture if you find one? I drew you a whale.'
export const thoughts = {
  near: 'Two marks now. I wonder what she will see in them.',
  middle: 'I am glad I looked twice.',
  far: 'It came back. The other part is still missing.',
}

type Stage =
  | 'wake'
  | 'home'
  | 'earth'
  | 'venus'
  | 'calibrate'
  | 'unlock'
  | 'map'
  | 'cruise'
  | 'arrival'
  | 'letter'
  | 'curve'
  | 'kepler'
  | 'discovery'
  | 'orbit'
  | 'spectrum'
  | 'decide'
  | 'review'
  | 'compose'
  | 'transit'
  | 'coda'
  | 'atlas'
type Reference = keyof typeof templates
export type Comparison = { selected: number; ref: Reference; marks: Partial<Record<number, Mark>> }
export type Dial = { period: number; marked: number[]; gapped: boolean }
export type Draft = { personal: boolean; uncertain: boolean }
interface Report {
  id: string
  recorded: number
  reaches: number
  text: string
  attachments: string[]
  memory: Memory
}
interface Reply {
  id: string
  recorded: number
  reaches: number
  text: string
  rail: ReturnType<typeof rail>
  age: number
  attachment: Memory
}
export interface Campaign {
  id: string
  revision: number
  version: 1
  release: string
  story: string
  simulation: string
  seed: number
  stage: Stage
  returnTo?: 'curve' | 'kepler' | 'spectrum' | 'review'
  offered: string[]
  pins: string[]
  inspected: string[]
  reference: {
    earth: boolean
    venus: boolean
    hidden?: 'earth' | 'venus'
    toggled: boolean
    spot: number
  }
  target: Target
  model?: Model
  angle: number
  year: number
  memory?: Memory
  dial: Dial
  keplerDial: { period: number; index: number }
  archiveResult?: { id: string; period: number; candidate: boolean }
  calibration?: 'candidate' | 'ambiguous'
  comparison: Comparison
  observations: Observation[]
  draft: Draft
  report?: Report
  reply?: Reply
  keepsakes: string[]
}

function resetComparison(): Comparison {
  return { selected: 0, ref: 'water', marks: {} }
}

export function start(id: string, seed: number, practice = false): Campaign {
  return {
    id,
    seed,
    revision: 0,
    version: 1,
    release: practice ? 'practice-1' : manifest.id,
    offered: practice ? [fixture.id] : planets.map((p) => p.id),
    pins: [],
    inspected: [],
    story: 'first-light-1',
    simulation: 'radial-1',
    stage: practice ? 'arrival' : 'wake',
    reference: { earth: false, venus: false, toggled: false, spot: 0 },
    target: practice ? fixture : destination(planets[0]),
    year: practice ? voyage(fixture.ly).ready : LAUNCH,
    angle: 0,
    model: practice ? buildModel(fixture, seed, 'practice-1') : undefined,
    keplerDial: { period: 3, index: 108 },
    dial: { period: 2, marked: [], gapped: false },
    comparison: resetComparison(),
    observations: [],
    draft: { personal: true, uncertain: false },
    keepsakes: practice ? ['drawing'] : [],
  }
}
export function archive(run: Campaign) {
  return knownSignals(voyage(run.target.ly).path, run.year, run.report?.recorded)
}

export function finished(run: Campaign) {
  return run.observations.length === 2 || run.stage === 'review'
}
export function currentValues(run: Campaign) {
  return readings[run.target.route][finished(run) ? 1 : 0]
}

export function compared(run: Campaign) {
  const { marks, ref } = run.comparison
  const values = currentValues(run)
  return bands.every((_, i) => marks[i] === mark(values[i], templates[ref][i]))
}

export function reportText(run: Campaign) {
  const result = run.observations.at(-1)!
  return [
    letters[run.draft.uncertain ? 'uncertain' : result.finding],
    run.draft.personal
      ? memoryLines[run.memory!][1]
      : 'I’ve been thinking of the whale you drew. ' + memoryLines[run.memory!][1],
  ].join(' ')
}

export function answer(report: Report, reaches: number): Reply {
  const year = report.reaches
  const age = Math.floor(year - BIRTH)
  const where = rail(year)
  const intro =
    year === 2272
      ? 'I was six when I drew that whale. Today I turned thirty.'
      : `I was six when I drew that whale. I’m ${age} now.`
  const text =
    intro +
    ' That’s my coat hitting the microphone. The sea starts just after. ' +
    (where === 'iron'
      ? 'That little ringing sound is the rail. I hit it with my sleeve.'
      : 'They replaced the iron. I miss the little bell sound it made.')
  return {
    recorded: year,
    reaches,
    age,
    text,
    id: report.id + '-reply',
    rail: where,
    attachment: report.memory,
  }
}

export type Action =
  | { type: 'focus'; spot: number }
  | { type: 'toggle'; world: 'earth' | 'venus' }
  | { type: 'look' }
  | { type: 'shelve' }
  | { type: 'reference'; band: number }
  | { type: 'moveOn' }
  | { type: 'select'; id: string }
  | { type: 'pin'; id: string }
  | { type: 'inspect' }
  | { type: 'rotate'; angle: number }
  | { type: 'land' }
  | { type: 'receive' }
  | { type: 'launch' }
  | { type: 'open' }
  | { type: 'remember'; memory: Memory }
  | { type: 'adjust'; dial: Partial<Dial> }
  | { type: 'calibrate'; result: 'candidate' | 'ambiguous' }
  | { type: 'tune'; dial: Partial<Campaign['keplerDial']> }
  | { type: 'kepler'; candidate: boolean }
  | { type: 'compare'; comparison: Partial<Comparison> }
  | { type: 'record'; finding: Finding }
  | { type: 'decide'; wait: boolean }
  | { type: 'edit'; draft: Partial<Draft> }
  | { type: 'back' }
  | { type: 'send' }
  | { type: 'advance' }
  | { type: 'close' }
  | { type: 'nextSignal' }

// Only these commands can advance mission time. Reading and replays never dispatch one.
export function apply(run: Campaign, action: Action): Campaign {
  const { stage, year, target, observations, report } = run
  const patch = (changes: Partial<Campaign>): Campaign => ({
    ...run,
    ...changes,
    revision: run.revision + 1,
  })
  switch (action.type) {
    case 'focus':
      if (stage === 'home') return patch({ reference: { ...run.reference, spot: action.spot } })
      break
    case 'shelve':
      if (stage === 'curve' || stage === 'kepler' || stage === 'spectrum' || stage === 'review')
        return patch({ stage: 'orbit', returnTo: stage })
      break
    case 'look':
      if (stage === 'orbit' && run.returnTo)
        return patch({ stage: run.returnTo, returnTo: undefined })
      if (stage === 'home' && run.reference.spot === 0)
        return patch({ stage: 'earth', reference: { ...run.reference, earth: true } })
      if (stage === 'venus') return patch({ stage: 'calibrate' })
      break
    case 'toggle':
      if (stage === 'calibrate')
        return patch({
          reference: {
            ...run.reference,
            toggled: true,
            hidden: run.reference.hidden === action.world ? undefined : action.world,
          },
        })
      break
    case 'reference':
      if (
        stage === 'calibrate' &&
        run.reference.toggled &&
        action.band === 1 &&
        !run.reference.hidden
      )
        return patch({ stage: 'unlock', reference: { ...run.reference, venus: true } })
      break
    case 'moveOn':
      if (stage === 'discovery') return patch({ stage: finished(run) ? 'compose' : 'decide' })
      if (stage === 'wake') return patch({ stage: 'home' })
      if (stage === 'earth') return patch({ stage: 'venus' })
      if (stage === 'unlock') return patch({ stage: 'map' })
      break
    case 'select': {
      const p = planets.find((p) => p.id === action.id)
      if (stage === 'map' && run.offered.includes(action.id) && p)
        return patch({ target: destination(p) })
      break
    }
    case 'pin':
      if (stage === 'map' && run.offered.includes(action.id))
        return patch({
          pins: run.pins.includes(action.id)
            ? run.pins.filter((id) => id !== action.id)
            : [...run.pins.slice(-1), action.id],
        })
      break
    case 'inspect':
      if (!run.inspected.includes(target.id))
        return patch({ inspected: [...run.inspected, target.id] })
      break
    case 'rotate':
      if (run.model && action.angle >= 0 && action.angle < 360)
        return patch({ angle: action.angle })
      break
    case 'launch':
      if (stage === 'map' && run.reference.venus)
        return patch({ stage: 'cruise', model: buildModel(target, run.seed, run.release) })
      break
    case 'land': {
      const trip = voyage(target.ly)
      if (stage === 'cruise')
        return patch({
          stage: 'arrival',
          year: trip.arrival,
          keepsakes: trip.drawing <= trip.arrival ? ['drawing'] : [],
        })
      break
    }
    case 'receive': {
      const trip = voyage(target.ly)
      if (stage === 'arrival' && year < trip.drawing)
        return patch({ year: trip.drawing, keepsakes: ['drawing'] })
      break
    }
    case 'open':
      if (stage === 'arrival' && year >= voyage(target.ly).ready) return patch({ stage: 'letter' })
      break
    case 'remember':
      if (stage === 'letter') return patch({ memory: action.memory, stage: 'curve' })
      break
    case 'adjust':
      if (stage === 'curve') return patch({ dial: { ...run.dial, ...action.dial } })
      break
    case 'calibrate': {
      if (stage !== 'curve') break
      const { period, gapped, marked } = run.dial
      const check = evaluateFold(period, gapped, marked)
      if (action.result === 'candidate' ? !check.accepted : !check.ambiguous) break
      return patch({
        stage: run.release === 'practice-1' ? 'spectrum' : 'kepler',
        calibration: action.result,
      })
    }
    case 'tune':
      if (stage === 'kepler') return patch({ keplerDial: { ...run.keplerDial, ...action.dial } })
      break
    case 'kepler':
      if (stage === 'kepler' && fitsKepler(run.keplerDial.period))
        return patch({
          stage: 'orbit',
          returnTo: 'spectrum',
          archiveResult: {
            id: kepler.product,
            period: run.keplerDial.period,
            candidate: action.candidate,
          },
        })
      break
    case 'compare':
      if (stage === 'spectrum' || stage === 'review')
        return patch({ comparison: { ...run.comparison, ...action.comparison } })
      break
    case 'record': {
      if ((stage !== 'spectrum' && stage !== 'review') || !compared(run)) break
      const first = stage === 'spectrum'
      const entry = observe(
        target.id,
        year,
        currentValues(run),
        action.finding,
        first ? undefined : observations[0],
        run.comparison.ref,
      )
      return patch({
        stage: run.release !== 'practice-1' ? 'discovery' : first ? 'decide' : 'compose',
        observations: first ? [entry] : [observations[0], entry],
      })
    }
    case 'decide':
      if (stage === 'decide')
        return action.wait
          ? patch({
              year: preview(target.ly, true).sent,
              stage: 'review',
              comparison: resetComparison(),
            })
          : patch({ stage: 'compose' })
      break
    case 'edit':
      if (stage === 'compose') return patch({ draft: { ...run.draft, ...action.draft } })
      break
    case 'back':
      if (stage === 'calibrate') return patch({ stage: 'venus' })
      if (stage === 'compose') return patch({ stage: finished(run) ? 'review' : 'decide' })
      break
    case 'send': {
      if (stage !== 'compose' || report || !observations.length || !run.memory) break
      const { earth } = preview(target.ly, finished(run))
      return patch({
        stage: 'transit',
        report: {
          id: run.id + '-report-1',
          recorded: year,
          reaches: earth,
          memory: run.memory,
          text: reportText(run),
          attachments: observations.map((o) => o.id),
        },
      })
    }
    case 'advance': {
      if (stage !== 'transit' || !report) break
      const { returned } = preview(target.ly, finished(run))
      const reply = answer(report, returned)
      return patch({
        stage: 'coda',
        year: returned,
        reply,
        keepsakes: [...run.keepsakes, reply.attachment],
      })
    }
    case 'close':
      if (stage === 'coda') return patch({ stage: 'atlas' })
      break
    case 'nextSignal': {
      if (stage !== 'atlas') break
      const signal = knownSignals(voyage(target.ly).path, Infinity).find((s) => s.reception > year)
      if (signal) return patch({ year: signal.reception })
      break
    }
  }
  return run
}
export function received(run: Campaign) {
  return `Recorded ${DRAWING} · Received ${date(voyage(run.target.ly).drawing)}`
}
