// Trusted, private stdio worker for the optional save API. It shares the browser's clock and reader.
import { createInterface } from 'node:readline'
import { copyCampaign, verifyCampaign } from '../src/engine/backup'
import { apply, archive, start, type Action, type Campaign } from '../src/engine/campaign'
import { memoryLines } from '../src/engine/story'
import { findingText } from '../src/engine/evidence'

type GameAction = Exclude<Action, { type: 'annotate' | 'bookmark' | 'erase' }>
type Check = (value: unknown) => boolean
type Shape = Record<string, Check>
const object = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype
const number: Check = Number.isFinite
const flag: Check = (v) => typeof v === 'boolean'
const oneOf =
  (...choices: string[]): Check =>
  (v) =>
    typeof v === 'string' && choices.includes(v)
const indices: Check = (v) => Array.isArray(v) && v.every(Number.isInteger)
const fields =
  (shape: Shape, allowEmpty = false): Check =>
  (v) =>
    object(v) &&
    (allowEmpty || Object.keys(v).length > 0) &&
    Object.entries(v).every(([k, item]) => Object.hasOwn(shape, k) && shape[k](item))
const mark = oneOf('match', 'mismatch', 'gap')
const target: Check = (v) => typeof v === 'string' && v.length <= 128

// Shape-check only the submitted controls. The engine and replay check their values in context.
const input: Record<GameAction['type'], Shape> = {
  focus: { spot: number },
  toggle: { world: oneOf('earth', 'venus') },
  look: {},
  shelve: {},
  reference: { band: number },
  moveOn: {},
  select: { id: target },
  pin: { id: target },
  inspect: {},
  rotate: { angle: number },
  land: {},
  receive: {},
  launch: {},
  open: {},
  remember: { memory: oneOf(...Object.keys(memoryLines)) },
  adjust: { dial: fields({ period: number, marked: indices, gapped: flag }) },
  calibrate: { result: oneOf('candidate', 'ambiguous') },
  tune: { dial: fields({ period: number, index: number, anchors: indices }) },
  kepler: { candidate: flag },
  compare: {
    comparison: fields({
      selected: number,
      ref: oneOf('water', 'other'),
      marks: fields({ 0: mark, 1: mark, 2: mark }, true),
    }),
  },
  record: { finding: oneOf(...Object.keys(findingText)) },
  decide: { wait: flag },
  edit: { draft: fields({ personal: flag, uncertain: flag, picture: flag }) },
  back: {},
  send: {},
  advance: {},
  close: {},
  lead: { option: number },
  nextSignal: {},
}
function valid(action: unknown): action is GameAction {
  if (!object(action) || typeof action.type !== 'string' || !Object.hasOwn(input, action.type))
    return false
  const shape = input[action.type as GameAction['type']]
  return (
    Object.keys(action).length === Object.keys(shape).length + 1 &&
    Object.entries(shape).every(([key, test]) => Object.hasOwn(action, key) && test(action[key]))
  )
}
function read(raw: unknown) {
  if (!object(raw) || Object.hasOwn(raw, 'journal')) throw Error()
  return verifyCampaign(raw)
}
function processRequest(request: {
  op: string
  id: string
  seed: number
  state: unknown
  action: unknown
}) {
  let state: Campaign
  switch (request.op) {
    case 'new':
      state = read(start(request.id, request.seed))
      break
    case 'import':
      state = copyCampaign(read(request.state), request.id)
      break
    case 'read':
      state = read(request.state)
      break
    case 'action': {
      if (!valid(request.action)) throw Error()
      const current = read(request.state)
      if (request.action.type === 'inspect' && current.stage !== 'map') throw Error()
      const updated = apply(current, request.action)
      if (updated.revision !== current.revision + 1) throw Error()
      state = read(updated)
      break
    }
    default:
      throw Error()
  }
  if (state.id !== request.id) throw Error()
  // A reply in flight is still private to Earth. Only persist what Lumen knows.
  return { state, signals: archive(state) }
}

const reader = createInterface({ input: process.stdin, crlfDelay: Infinity, terminal: false })
for await (const line of reader) {
  try {
    process.stdout.write(JSON.stringify(processRequest(JSON.parse(line))) + '\n')
  } catch {
    process.stdout.write('{"rejected":true}\n')
  }
}
