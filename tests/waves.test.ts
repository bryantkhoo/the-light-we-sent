import { test } from 'node:test'
import assert from 'node:assert/strict'
import { synth, rate } from '../src/art/waves.ts'

// Measure each partial only while the sleeve hits the handrail.
function amplitude(data: Float32Array, frequency: number) {
  let real = 0,
    imaginary = 0
  for (let i = 1.2 * rate; i < 2 * rate; i++) {
    const angle = (2 * Math.PI * frequency * i) / rate
    real += data[i] * Math.cos(angle)
    imaginary += data[i] * Math.sin(angle)
  }
  return Math.hypot(real, imaginary) / (0.4 * rate)
}

test('Pier audio · the same surf with a resonant tap only on iron, at a safe digital peak', () => {
  const iron = synth('iron')
  const timber = synth('timber')
  for (const { data, peaks } of [iron, timber]) {
    assert.equal(data.length, 13 * rate)
    assert.equal(peaks.length, 156)
    assert.ok(data.every((value) => Math.abs(value) < 0.9))
    assert.ok(peaks.slice(0, 14).some((v) => v > 0.1)) // coat
    assert.ok(peaks.slice(38, 68).some((v) => v > 0.1)) // first wave
    assert.ok(peaks.slice(80, 125).some((v) => v > 0.1)) // second wave
    assert.ok(peaks.at(-1)! < 0.01)
  }
  assert.deepEqual(iron.data.slice(0, rate * 1.2), timber.data.slice(0, rate * 1.2))
  // The iron tone decays exponentially to far below a single 16-bit audio step.
  const end = timber.data.slice(-rate)
  assert.ok(iron.data.slice(-rate).every((v, i) => Math.abs(v - end[i]) < 1e-7))
  for (const frequency of [970, 2031]) {
    assert.ok(amplitude(iron.data, frequency) > 0.025)
    assert.ok(amplitude(timber.data, frequency) < 0.002)
  }
})
