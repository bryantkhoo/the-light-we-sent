import test from 'node:test'
import assert from 'node:assert/strict'
import { cueFor, cues, measure, type Cue } from '../src/art/music'

test('Score keeps time for three different passes, including the quiet pass', () => {
  const phrases = new Set<string>()
  for (const cue of Object.keys(cues) as Cue[]) {
    for (let turn = 0; turn < 3; turn++) {
      const phrase = Array.from({ length: 16 }, (_, i) => measure(cue, i + 16 * turn))
      assert.ok(!phrases.has(JSON.stringify(phrase)))
      phrases.add(JSON.stringify(phrase))
      for (const [i, bar] of phrase.entries()) {
        if (!bar.length) {
          assert.equal(cue, 'glass')
          assert.ok(phrase[i - 1]?.length > 0 && phrase[(i + 1) % 16].length > 0)
        }
        for (const note of bar) {
          assert.ok(note.pitch >= 29 && note.pitch <= 90)
          assert.ok(note.at >= 0 && note.at < 6 && note.length > 0)
          assert.ok(Math.abs(note.pan) <= 1)
          assert.ok(note.gain > 0 && note.gain < 0.1)
        }
      }
    }
  }
})
test('Amara’s answer brings the first four notes home at a slower tempo', () => {
  const theme = (cue: Cue) =>
    Array.from({ length: 3 }, (_, i) => measure(cue, i))
      .flat()
      .filter((note) => note.voice === 'felt' && note.pan === 0.1)
      .map((n) => n.pitch)
      .slice(0, 4)
  assert.deepEqual(theme(cueFor()), [69, 74, 76, 78])
  assert.deepEqual(theme(cueFor('coda')), theme(cueFor()))
  assert.ok(cues.shore.pulse > cues.horizon.pulse)
  assert.notEqual(cueFor('cruise'), cueFor('map'))
  assert.equal(cueFor('curve'), cueFor('kepler'))
})
