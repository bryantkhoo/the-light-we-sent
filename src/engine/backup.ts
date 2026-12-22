import { manifest } from '../data/catalogue'
import { topicIds } from '../data/topics'
import {
  apply,
  currentValues,
  noteLimit,
  start,
  type Action,
  type Campaign,
  type Comparison,
} from './campaign'
import { mark, templates } from './evidence'
import { photometry } from './kepler'
import { currentStory, memoryLines } from './story'

// A save contains one committed snapshot. Validate it before it can be selected or written.
// Only player choices are inputs. Recompute every clock, observation, message and attachment.
const invalid = 'This journey is incomplete or inconsistent. The original is unchanged.'
export class SaveIssue extends Error {}
function check(condition: unknown, reason = invalid): asserts condition {
  if (!condition) throw new SaveIssue(reason)
}
function integer(n: number, max = Number.MAX_SAFE_INTEGER - 1) {
  check(Number.isSafeInteger(n) && n >= 0 && n <= max)
}
function oneOf<T>(v: T, options: readonly T[]) {
  check(options.includes(v))
  return v
}
function unique<T>(list: T[], options: readonly T[], limit = options.length) {
  check(Array.isArray(list) && list.length <= limit && new Set(list).size === list.length)
  return list.map((v) => oneOf(v, options))
}
function angle(n: number) {
  check(Number.isFinite(n) && n >= 0 && n < 360)
  return n
}
function record(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) === Object.prototype
  )
}
// Compare own fields, independent of key order or omission of an optional undefined field.
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (Array.isArray(a) && Array.isArray(b))
    return a.length === b.length && b.every((v, i) => same(a[i], v))
  if (!record(a) || !record(b)) return false
  const keys = (r: Record<string, unknown>) => Object.keys(r).filter((k) => r[k] !== undefined)
  return (
    keys(a).length === keys(b).length &&
    keys(b).every((k) => Object.hasOwn(a, k) && same(a[k], b[k]))
  )
}
function restore(s: Campaign) {
  check(record(s))
  check(s.version === 1, 'This save needs a different reader. First Light supports version 1.')
  check(
    s.release === 'practice-1' || s.release === manifest.id,
    'This release is unavailable. Open the matching game files to resume.',
  )
  check(
    (s.story === manifest.story || s.story === currentStory) &&
      s.simulation === manifest.simulation,
    'This story or clock version is unavailable.',
  )
  check(typeof s.id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(s.id))
  integer(s.revision)
  integer(s.seed, 0xffffffff)
  check(Array.isArray(s.observations) && s.observations.length <= 2)
  const practice = s.release === 'practice-1'
  const stopped = s.stage === 'orbit' ? s.returnTo : s.stage
  check(stopped)
  let r = start(s.id, s.seed, practice, s.story)
  const years = new Set([r.year])
  const act = (action: Action) => {
    const next = apply(r, action)
    check(next !== r)
    r = next
    years.add(r.year)
  }
  function bands(ref: Comparison['ref'], partial?: Comparison) {
    check(typeof ref === 'string' && Object.hasOwn(templates, ref))
    const values = currentValues(r)
    const marks: Comparison['marks'] = {}
    values.forEach((v, i) => {
      if (!partial || Object.hasOwn(partial.marks, i)) marks[i] = mark(v, templates[ref][i])
    })
    const selected = partial?.selected ?? 0
    integer(selected, 2)
    act({ type: 'compare', comparison: { ref, marks, selected } })
  }
  const second = s.observations.length === 2 || stopped === 'review'
  const toggles = () => {
    if (!s.reference.toggled) return
    const world = s.reference.hidden ?? 'earth'
    check(world === 'earth' || world === 'venus')
    act({ type: 'toggle', world })
    if (!s.reference.hidden) act({ type: 'toggle', world })
  }
  // Replay the shortest valid path to each scene. Shelving returns to a particular tool.
  for (let step = 0; step < 32; step++) {
    const stage = r.stage
    const stop =
      stage === stopped && !(stage === 'discovery' && second && r.observations.length < 2)
    if (stage === 'home') {
      integer(s.reference.spot, 2)
      act({ type: 'focus', spot: s.reference.spot })
    } else if (stage === 'venus' && stop && s.reference.toggled) {
      act({ type: 'look' })
      toggles()
      act({ type: 'back' })
    } else if (stage === 'calibrate') toggles()
    else if (stage === 'map') {
      for (const id of unique(s.pins, r.offered, 2)) act({ type: 'pin', id })
      for (const id of unique(s.inspected, r.offered)) {
        act({ type: 'select', id })
        act({ type: 'inspect' })
      }
      act({ type: 'select', id: s.target.id })
    } else if (stage === 'arrival' && s.year !== r.year && !r.keepsakes.includes('drawing'))
      act({ type: 'receive' })
    else if (stage === 'curve') {
      const { period, gapped } = s.dial
      const marked = unique(
        s.dial.marked,
        Array.from({ length: 11 }, (_, i) => i),
      )
      check(period >= 1 && period <= 10 && Number.isFinite(period) && typeof gapped === 'boolean')
      act({ type: 'adjust', dial: { period, gapped, marked } })
    } else if (stage === 'kepler') {
      const { period, index, anchors } = s.keplerDial
      integer(index, photometry.length - 1)
      check(period >= 1 && period <= 5 && Number.isFinite(period))
      act({
        type: 'tune',
        dial:
          anchors === undefined
            ? { period, index }
            : { period, index, anchors: unique(anchors, [0, 1, 2, 3], 2) },
      })
    } else if (stage === 'spectrum' || stage === 'review') {
      const o = s.observations[stage === 'review' ? 1 : 0]
      // Back from a second draft can reopen an already recorded second trace.
      if (stop && stage === 'review' && o) {
        bands(o.reference)
        act({ type: 'record', finding: o.finding })
        if (!practice) act({ type: 'moveOn' })
        act({ type: 'back' })
      }
      if (stage === 'spectrum' && second && !stop) bands(o.reference)
      else bands(s.comparison.ref, s.comparison)
    } else if (stage === 'atlas') {
      if (s.year > r.year) act({ type: 'nextSignal' })
      if (s.lead !== undefined) act({ type: 'lead', option: s.lead })
    }
    if (stop) {
      if (s.stage === 'orbit') act({ type: 'shelve' })
      break
    }
    switch (stage) {
      case 'wake':
      case 'earth':
      case 'unlock':
      case 'discovery':
        act({ type: 'moveOn' })
        break
      case 'home':
      case 'venus':
      case 'orbit':
        act({ type: 'look' })
        break
      case 'calibrate':
        act({ type: 'reference', band: 1 })
        break
      case 'map':
        act({ type: 'launch' })
        break
      case 'cruise':
        act({ type: 'land' })
        break
      case 'arrival':
        act({ type: 'open' })
        break
      case 'letter':
        check(typeof s.memory === 'string' && Object.hasOwn(memoryLines, s.memory))
        act({ type: 'remember', memory: s.memory })
        break
      case 'curve':
        check(s.calibration === 'candidate' || s.calibration === 'ambiguous')
        act({ type: 'calibrate', result: s.calibration })
        break
      case 'kepler':
        check(typeof s.archiveResult?.candidate === 'boolean')
        act({ type: 'kepler', candidate: s.archiveResult.candidate })
        break
      case 'spectrum':
      case 'review': {
        const entry = s.observations[stage === 'review' ? 1 : 0]
        act({ type: 'record', finding: entry.finding })
        break
      }
      case 'decide':
        act({ type: 'decide', wait: second })
        break
      case 'compose':
        if (s.report?.image) act({ type: 'rotate', angle: angle(s.report.image.angle) })
        act({ type: 'edit', draft: validatedDraft(s.draft) })
        act({ type: 'send' })
        break
      case 'transit':
        act({ type: 'advance' })
        break
      case 'coda':
        act({ type: 'close' })
        break
      default:
        throw new SaveIssue(invalid)
    }
  }
  check(s.stage === r.stage)
  if (r.model) act({ type: 'rotate', angle: angle(s.angle) })
  if (r.observations.length) r.draft = validatedDraft(s.draft)
  // Private text never participates in replay or scientific inference.
  if (s.journal) {
    const bookmarks = unique(s.journal.bookmarks, topicIds)
    check(Array.isArray(s.journal.notes))
    const ids = new Set<number>()
    const notes = s.journal.notes.map(({ id, year, body, observation }) => {
      integer(id, s.revision)
      check(id > 0 && !ids.has(id) && years.has(year))
      ids.add(id)
      check(typeof body === 'string' && body.length <= noteLimit && body.trim().length > 0)
      check(
        observation === undefined ||
          r.observations.some((o) => o.id === observation && o.year <= year),
      )
      return { id, year, body, observation }
    })
    r.journal = { bookmarks, notes }
  }
  r.revision = s.revision
  check(same(s, r))
  return r
}
function validatedDraft(draft: Campaign['draft']) {
  const { picture, personal, uncertain } = draft
  check([picture, personal, uncertain].every((v) => typeof v === 'boolean'))
  return { personal, uncertain, picture }
}
export function verifyCampaign(raw: unknown) {
  try {
    return restore(raw as Campaign)
  } catch (e) {
    if (e instanceof SaveIssue) throw e
    throw new SaveIssue(invalid)
  }
}
export function copyCampaign(original: Campaign, id: string) {
  const r = verifyCampaign(original)
  r.id = id
  if (r.report) r.report.id = id + '-report-1'
  if (r.reply) r.reply.id = id + '-report-1-reply'
  return verifyCampaign(r)
}
export function readBackup(text: string) {
  try {
    const value: unknown = JSON.parse(text)
    return verifyCampaign(value)
  } catch (e) {
    if (e instanceof SaveIssue) throw e
    throw new SaveIssue('Choose a First Light JSON save.')
  }
}
