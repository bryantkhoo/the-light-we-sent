import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { planets } from '../src/data/catalogue'
import { readBackup, verifyCampaign, copyCampaign } from '../src/engine/backup'
import { apply, start, currentValues, type Action, type Campaign } from '../src/engine/campaign'
import { mark, templates, supported } from '../src/engine/evidence'

const sample = readFileSync(new URL('../docs/examples/meridian.json', import.meta.url), 'utf8')
const clean = (v: unknown) => JSON.parse(JSON.stringify(v))
test('The sample is synthetic, stays pinned across new starts, copies without collisions and has no private notes', () => {
  const older = readBackup(sample)
  assert.equal(older.release, 'practice-1')
  assert.equal(older.journal, undefined)
  assert.equal(start('release', 0).release, 'r001')
  const copy = copyCampaign(older, 'new')
  assert.equal(older.report?.id, 'meridian-example-report-1')
  assert.equal(copy.report?.id, 'new-report-1')
  assert.deepEqual(copy.observations, older.observations)
  assert.equal(copy.report?.text, older.report?.text)
  assert.equal(copy.report?.reaches, 2280)
  assert.equal(copy.reply, undefined)
  const complete = verifyCampaign(apply(copy, { type: 'advance' }))
  assert.equal(complete.reply?.reaches, 2292)
  assert.equal(complete.reply?.id, 'new-report-1-reply')
  assert.equal(copyCampaign(complete, 'again').reply?.variant, complete.reply?.variant)
})
test('Save validation rejects foreign releases, untrusted fields, unsupported findings, skewed clocks and early mail', () => {
  const original = readBackup(sample)
  for (const patch of [
    { version: 2 },
    { release: 'later' },
    { story: 'other' },
    { simulation: 'faster' },
    { stage: 'coda' },
    { target: { ...original.target, ly: 22 } },
    {
      observations: [original.observations[0], { ...original.observations[1], values: [5, 4, 1] }],
    },
    { keepsakes: ['drawing', 'drawing'] },
    { year: 2269 },
    { seed: 98765 },
    { revision: -1 },
    { report: { ...original.report, text: 'Found an ocean' } },
    { report: { ...original.report, reaches: 2281 } },
    { reply: apply(original, { type: 'advance' }).reply },
    { journal: { bookmarks: ['future'], notes: [] } },
    { calibration: 'ambiguous' },
    { stage: 'other' },
    { memory: 'voice' },
    { target: null },
    { archiveResult: {} },
    { angle: 360 },
    { offered: ['elsewhere'] },
    {
      journal: { bookmarks: [], notes: [{ id: 1, year: 2260, body: 'x', observation: 'missing' }] },
    },
  ]) {
    assert.throws(
      () => verifyCampaign({ ...original, ...patch }),
      /version|release|unavailable|inconsistent/i,
    )
  }
  for (const raw of ['null', '[0]', 'invalid', '{}', '{"__proto__":{}}'])
    assert.throws(() => readBackup(raw))
  assert.equal(original.year, 2268)
})
test('Restore every intermediate state across real routes, both windows, shelving, earlier drafts, all memories and notes', () => {
  let count = 0
  for (const p of planets)
    for (const wait of [true, false])
      for (const memory of ['sound', 'drawing', 'promise'] as const) {
        let r = start('check', 12345)
        function play(...actions: Action[]) {
          for (const action of actions) {
            r = apply(r, action)
            let recovered: Campaign
            try {
              recovered = readBackup(JSON.stringify(r))
            } catch (err) {
              throw new Error(
                [p.id, wait, action.type, r.stage, r.returnTo, r.observations.length].join('/'),
                { cause: err },
              )
            }
            assert.deepEqual(clean(recovered), clean(r))
            count++
          }
        }
        play(
          { type: 'annotate', body: 'Text with ?&< marks' },
          { type: 'moveOn' },
          { type: 'focus', spot: 2 },
          { type: 'focus', spot: 0 },
          { type: 'look' },
          { type: 'moveOn' },
          { type: 'look' },
          { type: 'toggle', world: 'venus' },
          { type: 'back' },
          { type: 'look' },
          { type: 'toggle', world: 'venus' },
          { type: 'reference', band: 1 },
          { type: 'moveOn' },
          { type: 'pin', id: p.id },
          { type: 'inspect' },
          { type: 'select', id: p.id },
          { type: 'inspect' },
          { type: 'launch' },
          { type: 'land' },
          { type: 'receive' },
          { type: 'open' },
          { type: 'remember', memory },
          { type: 'adjust', dial: { period: 4, marked: [1, 5, 9] } },
          { type: 'shelve' },
          { type: 'look' },
          { type: 'calibrate', result: 'candidate' },
          { type: 'tune', dial: { period: 2.47, index: 118 } },
          { type: 'shelve' },
          { type: 'look' },
          { type: 'kepler', candidate: false },
          { type: 'look' },
        )
        function record() {
          const values = currentValues(r)
          const marks = Object.fromEntries(values.map((n, i) => [i, mark(n, templates.other[i])]))
          const finding =
            memory === 'promise' ? 'uncertain' : supported(values, r.observations[0]?.values)
          play(
            { type: 'compare', comparison: { selected: 2, ref: 'other', marks } },
            { type: 'shelve' },
            { type: 'look' },
            { type: 'record', finding },
            { type: 'rotate', angle: 15 },
            { type: 'moveOn' },
          )
        }
        record()
        play(
          { type: 'decide', wait: false },
          { type: 'edit', draft: { personal: false, picture: true } },
          { type: 'back' },
          { type: 'bookmark', topic: 'curve' },
          { type: 'annotate', body: 'A trace', observation: r.observations[0].id },
          { type: 'decide', wait },
        )
        if (wait) {
          record()
          play(
            { type: 'back' },
            { type: 'compare', comparison: { marks: {}, ref: 'water' } },
            { type: 'shelve' },
            { type: 'look' },
          )
          record()
        }
        play(
          { type: 'send' },
          { type: 'rotate', angle: 30 },
          { type: 'advance' },
          { type: 'close' },
          { type: 'lead', option: 1 },
          { type: 'nextSignal' },
          { type: 'annotate', body: 'Completed' },
        )
        assert.equal(r.stage, 'atlas')
        assert.equal(r.report?.image?.angle, 15)
        assert.equal(r.angle, 30)
      }
  assert.ok(count > 900)
})

test('A direct comparison unlocks the map and both editions replay their own mail', () => {
  let r = start('test', 315)
  assert.equal(r.story, 'first-light-2')
  for (const a of [
    { type: 'moveOn' },
    { type: 'look' },
    { type: 'moveOn' },
    { type: 'look' },
  ] as const)
    r = apply(r, a)
  assert.equal(r.stage, 'calibrate')
  assert.strictEqual(apply(r, { type: 'reference', band: 2 }), r)
  assert.equal(verifyCampaign(apply(r, { type: 'reference', band: 1 })).stage, 'unlock')
  const old = readBackup(sample)
  assert.equal(old.story, 'first-light-1')
  assert.throws(() => verifyCampaign({ ...old, story: r.story }))
  const received = apply(old, { type: 'advance' })
  assert.match(verifyCampaign(received).reply!.text, /miss the little bell/)
  assert.throws(() => verifyCampaign({ ...received, story: r.story }))
})
