import assert from 'node:assert/strict'
import { test } from 'node:test'
import { archive, apply, start, type Campaign, type Action } from '../src/engine/campaign'
import { answer, correspondent, memoryLines, type Memory } from '../src/engine/story'
import { preview, rail, PIER } from '../src/engine/clock'
import { planets } from '../src/data/catalogue'
import { mark, supported, templates, type Trace } from '../src/engine/evidence'

function sample(run: Campaign, values: Trace) {
  const marks = Object.fromEntries(values.map((s, i) => [i, mark(s, templates.water[i])]))
  const previous = run.observations[0]?.values
  return [
    { type: 'compare', comparison: { marks } },
    { type: 'record', finding: supported(values, previous) },
    { type: 'moveOn' },
  ] satisfies Action[]
}
test('Family correspondence follows a dated assignment rather than age', () => {
  assert.equal(correspondent(2332, { handover: 2325 }), 'Family')
  assert.equal(correspondent(2324, { handover: 2325 }), 'Amara')
  assert.equal(correspondent(2332, { unavailable: 2325 }), 'Archive')
  assert.equal(correspondent(2332), 'Amara')
})
test('Changing the recording on the same send date never changes the rail', () => {
  const original = {
    id: '1',
    recorded: 2260,
    reaches: 2272,
    text: '',
    attachments: ['reading'],
    memory: 'sound',
    finding: 'uncertain',
  } as const
  const replies = ([2272, 2280] as const).map((year) =>
    (Object.keys(memoryLines) as Memory[]).map((memory) => {
      const report = { ...original, attachments: ['reading'], reaches: year, memory }
      const reply = answer(report, year + 12)
      assert.equal(reply.age, year - 2242)
      assert.equal(reply.rail, rail(year))
      assert.equal(reply.attachment, memory)
      assert.equal(reply.recorded, year)
      assert.equal(reply.reaches, year + 12)
      return reply
    }),
  )
  assert.ok(replies[0].every((reply) => reply.rail === 'iron'))
  assert.ok(replies[1].every((reply) => reply.rail === 'timber'))
})
test('Same save fork at the decision, one spend and one send per branch', () => {
  const fixture = start('same', 4, true)
  const play = (run: Campaign, actions: Action[]) => actions.reduce(apply, run)
  const calibrated = play(fixture, [
    { type: 'open' },
    { type: 'remember', memory: 'sound' },
    { type: 'adjust', dial: { period: 4, marked: [1, 5, 9] } },
    { type: 'calibrate', result: 'candidate' },
  ])
  const atDecision = play(calibrated, sample(calibrated, [4, 1, 1]))
  assert.equal(atDecision.stage, 'decide')
  const first = JSON.stringify(atDecision)
  for (const wait of [false, true]) {
    const time = preview(12, wait)
    const chosen = apply(atDecision, { type: 'decide', wait })
    assert.equal(chosen.year, time.sent)
    assert.strictEqual(apply(chosen, { type: 'decide', wait: true }), chosen)
    const compose = wait ? play(chosen, sample(chosen, [1, 1, 1])) : chosen
    const transit = play(compose, [{ type: 'send' }, { type: 'send' }])
    assert.equal(transit.report!.reaches, time.earth)
    assert.equal(transit.report!.attachments.length, wait ? 2 : 1)
    assert.equal(transit.reply, undefined)
    const response = play(JSON.parse(JSON.stringify(transit)), [
      { type: 'advance' },
      { type: 'advance' },
    ])
    assert.equal(response.year, time.returned)
    assert.equal(response.reply!.rail, wait ? 'timber' : 'iron')
    assert.equal(response.keepsakes.length, 2)
    assert.equal(archive(response).filter((m) => m.id === 'reply').length, 1)
    assert.equal(archive(response).filter((m) => m.id === 'report').length, 1)
    const end = play(response, [{ type: 'close' }, { type: 'nextSignal' }, { type: 'nextSignal' }])
    assert.equal(end.reply!.age, wait ? 38 : 30)
    assert.equal(archive(end).filter((m) => m.id === 'bulletin').length, 1)
    assert.deepEqual(response.reply, end.reply)
  }
  assert.equal(JSON.stringify(atDecision), first)
})
test('The pier crossing only distinguishes the middle route', () => {
  for (const p of planets) {
    const first = preview(p.ly, false)
    const last = preview(p.ly, true)
    assert.equal(last.sent - first.sent, 8)
    assert.equal(last.returned - first.returned, 8)
    assert.equal(first.earth < PIER && last.earth >= PIER, p.route === 'middle')
  }
})
