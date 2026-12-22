import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  voyage,
  preview,
  transmissions,
  intercept,
  origin,
  PIER,
  rail,
  position,
  waveRadius,
  knownSignals,
  type Path,
} from '../src/engine/clock'

const fixture = voyage(12)
test('S1 · the young sender’s wave meets the endpoint once', () => {
  assert.equal(fixture.arrival, 2260)
  assert.equal(fixture.drawing, 2260)
  const log = knownSignals(fixture.path, 2260)
  assert.equal(log.length, 1)
  assert.deepEqual(
    [2247, 2248, 2254, 2260].map((t) => waveRadius(log[0], t)),
    [null, 0, 6, 12],
  )
  assert.equal(position(fixture.path, 2255)[0], 11)
  assert.deepEqual(position(fixture.path, 2260), [12, 0, 0])
})
test('S2 · outgoing light leaves a moving ship and its reply follows the ship', () => {
  const path: Path = [
    { year: 2260, position: [12, 0, 0] },
    { year: 2360, position: [32, 0, 0] },
  ]
  const log = transmissions(path, 2260)
  assert.equal(log.find((s) => s.id === 'report')!.reception, 2272)
  assert.equal(log.find((s) => s.id === 'reply')!.reception, 2290)
  assert.ok(!knownSignals(path, 2289, 2260).some((s) => s.id === 'reply'))
  assert.equal(intercept(origin, 2260, path), 2275)
  assert.equal(transmissions(path, 2275).find((s) => s.id === 'report')!.reception, 2290)
})
test('S4 · identical Earth history yields different personal replies', () => {
  assert.deepEqual(preview(12, false), { sent: 2260, earth: 2272, returned: 2284 })
  assert.deepEqual(preview(12, true), { sent: 2268, earth: 2280, returned: 2292 })
  assert.equal(rail(2272), 'iron')
  assert.equal(rail(PIER), 'timber')
  assert.equal(rail(2280), 'timber')
  for (const wait of [true, false]) {
    const { sent, returned } = preview(12, wait)
    const log = knownSignals(fixture.path, returned, sent)
    assert.deepEqual(
      log.map((s) => s.id),
      wait ? ['drawing', 'report', 'bulletin', 'reply'] : ['drawing', 'report', 'reply'],
    )
  }
})
test('S5 · the harbour change broadcasts without an outgoing report', () => {
  assert.deepEqual(
    knownSignals(fixture.path, 2287).map((s) => s.id),
    ['drawing'],
  )
  const received = knownSignals(fixture.path, 2288)
  assert.equal(received[1].emission, 2276)
  assert.deepEqual(received, knownSignals(fixture.path, 2290))
})
test('Slower than light, even when a signal reaches Lumen on a new leg', () => {
  assert.equal(voyage(4).drawing, 2252)
  assert.equal(voyage(15).drawing, 2260)
  const path: Path = [
    { year: 2000, position: [3, 4, 0] },
    { year: 2006, position: [3, 4, 0] },
    { year: 2012, position: [6, 8, 0] },
  ]
  assert.equal(intercept(origin, 2000, path), 2005)
  assert.equal(intercept(origin, 2003, path), 2013)
  assert.throws(() => intercept(origin, 2000, [path[0], { year: 2005, position: [6, 8, 0] }]))
  assert.throws(() => voyage(0))
})
