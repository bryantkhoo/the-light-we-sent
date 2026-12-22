import { test } from 'node:test'
import assert from 'node:assert/strict'
import { normalise, photometry, alignKepler, fitsKepler, dips } from '../src/engine/kepler'

test('Time sorting, reference, errors, quality mask and median for synthetic cadences', () => {
  const a = {
    time: 'TDB',
    bjd: 2454833,
    unit: 'e-/s',
    samples: [
      [6, 44, 0.1, 2],
      [4, 12, 1, 0],
      [5, 8, 1, 0],
    ],
  }
  const { samples, median } = normalise(a)
  assert.equal(median, 10)
  assert.deepEqual(
    samples.map((s) => s.t),
    [4, 5, 6],
  )
  assert.deepEqual(
    samples.map((s) => s.flux),
    [1.2, 0.8, null],
  )
  assert.deepEqual(
    samples.map((s) => s.error),
    [0.1, 0.1, null],
  )
  assert.throws(() => normalise({ ...a, time: '' }), /time/)
  assert.throws(() => normalise({ ...a, samples: [[1, 4, 1, 5]] }), /positive/)
  assert.throws(() => normalise({ ...a, samples: [[1, 0, 1, 0]] }), /positive/)
})
test('Kepler Q0 checks the observed repetitions and rejects an alias', () => {
  assert.equal(photometry.length, 476)
  assert.equal(photometry.filter((s) => s.valid).length, 433)
  assert.deepEqual(
    dips.map((d) => d.rows.length),
    [2, 3, 3, 1],
  )
  assert.equal(alignKepler(), 2.47)
  assert.ok(fitsKepler(2.47))
  assert.ok(!fitsKepler(1.235))
  assert.ok(!fitsKepler(4))
})

test('Two chosen centres estimate a single cycle even across skipped events', async () => {
  const { measureSpacing, alignedDipCount, fitsKepler } = await import('../src/engine/kepler')
  assert.equal(measureSpacing(0, 3), 2.47)
  assert.equal(measureSpacing(3, 0), 2.47)
  assert.ok(fitsKepler(measureSpacing(2, 3)))
  assert.equal(alignedDipCount(2.47), 4)
  assert.equal(alignedDipCount(3), 1)
  assert.throws(() => measureSpacing(0, 0))
  assert.throws(() => measureSpacing(1, 4))
})
