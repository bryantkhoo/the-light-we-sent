import { test } from 'node:test'
import assert from 'node:assert/strict'
import { practice } from '../src/data/practice'

test('teaching curve contains three dips and two optional midpoint gaps', () => {
  assert.deepEqual(
    practice.flux.flatMap((f, i) => (f < 1 ? [i] : [])),
    [1, 5, 9],
  )
  assert.deepEqual(practice.gaps, [3, 7])
})
