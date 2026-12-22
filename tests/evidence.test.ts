import { test } from 'node:test'
import assert from 'node:assert/strict'
import { evaluateFold, mark, observe, phase, readings, supported } from '../src/engine/evidence'
test('S3 · a contradiction is local to the right target and preserves earlier readings', () => {
  const [one, two] = readings.middle
  const first = observe('middle', 2260, one, 'shared')
  const second = observe('middle', 2268, two, 'faded', first)
  assert.equal(second.prior, first.id)
  assert.deepEqual(first.values, [4, 1, 1])
  assert.equal(second.status, 'simulated')
  assert.throws(() => observe('near', 2268, two, 'faded', first))
  assert.throws(() => observe('middle', 2268, two, 'pair', first))
  assert.equal(observe('middle', 2268, two, 'uncertain', first).finding, 'uncertain')
})
test('Missing is different from absent. Three is a detectable feature.', () => {
  assert.equal(mark(null, false), 'gap')
  assert.equal(mark(1, false), 'match')
  assert.equal(mark(3, false), 'mismatch')
  assert.equal(supported(readings.near[1], readings.near[0]), 'pair')
  assert.equal(supported(readings.far[0]), 'pair')
  assert.equal(supported(readings.far[1], readings.far[0]), 'partial')
})
test('Fold with full and gapped midpoints', () => {
  const run = (p: number) => evaluateFold(p, false, [1, 5, 9])
  assert.equal(phase(0, 4), 0.75)
  assert.deepEqual(run(2).contradictions, [3, 7])
  assert.deepEqual(run(8).missed, [5])
  assert.ok([3.98, 4, 4.02].every((p) => run(p).accepted))
  assert.ok(!run(4.03).accepted)
  assert.ok(!evaluateFold(4, false, [1, 1]).accepted)
  assert.ok(evaluateFold(2, true, [1, 5, 7]).ambiguous)
  assert.ok(!evaluateFold(2, true, [1, 5]).ambiguous)
})
