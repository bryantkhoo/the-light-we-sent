import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readBackup } from '../src/engine/backup'
import { apply, start } from '../src/engine/campaign'
import {
  BIRTH,
  DRAWING,
  PIER,
  transmissions,
  voyage,
  distance,
  position,
} from '../src/engine/clock'
import {
  correspondence,
  momentAt,
  ray,
  replayYear,
  type Correspondence,
} from '../src/engine/replay'
import { planets } from '../src/data/catalogue'

const sent = readBackup(
  readFileSync(new URL('../docs/examples/meridian.json', import.meta.url), 'utf8'),
)
test('Replaying Amara’s letters is read only, gated by the answer and bounded by Lumen’s clock', () => {
  assert.equal(correspondence(start('x', 3)), undefined)
  assert.equal(correspondence(sent), undefined)
  const run = apply(sent, { type: 'advance' })
  const before = JSON.stringify(run)
  const history = correspondence(run)!
  assert.deepEqual(
    history.stops.map((s) => [s.id, s.year]),
    [
      ['drawn', 2248],
      ['caught', 2260],
      ['sent', 2268],
      ['opened', 2280],
      ['news', 2288],
      ['answer', 2292],
    ],
  )
  assert.equal(momentAt(history, 0).age, 6)
  assert.equal(momentAt(history, 2280).age, 38)
  assert.equal(momentAt(history, 2295).earthLight, 2280)
  assert.equal(momentAt(history, 2285).next?.id, 'news')
  assert.equal(momentAt(history, 2285).previous?.id, 'opened')
  assert.equal(momentAt(history, 2280).previous?.id, 'sent')
  assert.equal(JSON.stringify(run), before)
})

test('Every dated caption gets reading time, including the two arrivals at GJ 876 b', () => {
  const { ly } = planets.find((p) => p.route === 'far')!
  const { path, ready } = voyage(ly)
  const signals = transmissions(path, ready)
  const news = signals.find((s) => s.id === 'bulletin')!.reception
  const opened = signals.find((s) => s.id === 'report')!.reception
  const end = signals.find((s) => s.id === 'reply')!.reception
  const history: Pick<Correspondence, 'start' | 'end' | 'stops'> = {
    start: DRAWING,
    end,
    stops: [
      { id: 'drawn', year: DRAWING },
      { id: 'caught', year: voyage(ly).drawing },
      { id: 'sent', year: ready },
      { id: 'news', year: news },
      { id: 'opened', year: opened },
      { id: 'answer', year: end },
    ],
  }
  assert.ok(opened - news > 0 && opened - news < 0.2)
  assert.equal(replayYear(history, news, 4000), news)
  assert.ok(replayYear(history, news, 4600) >= opened)
  assert.equal(replayYear(history, opened, -100), opened)
  const seen = new Map<string, number>()
  let last = history.start
  for (let ms = 0; ms <= 35_000; ms += 50) {
    const at = replayYear(history, history.start, ms)
    assert.ok(at >= last && at <= end)
    const stop = history.stops.findLast((s) => s.year <= at)!
    seen.set(stop.id, (seen.get(stop.id) ?? 0) + 50)
    last = at
  }
  for (const s of history.stops) assert.ok((seen.get(s.id) ?? 0) >= 4450, s.id)
  assert.equal(last, end)
})

test('A ray starts at its dated source and reaches the moving receiver exactly once', () => {
  for (const { ly } of planets) {
    const trip = voyage(ly)
    for (const delay of [0, 8]) {
      const all = transmissions(trip.path, trip.ready + delay)
      for (const s of all) {
        assert.equal(ray(s, s.emission - 1), undefined)
        const first = ray(s, s.emission)!
        assert.equal(first.from, first.to)
        const final = ray(s, s.reception)!
        assert.equal(final.moving, false)
        assert.deepEqual(ray(s, s.reception + 12), final)
        const expected = s.id === 'report' ? 0 : distance(position(trip.path, s.reception))
        assert.ok(Math.abs(final.to - expected) < 1e-9)
        const mid = ray(s, (s.reception + s.emission) * 0.5)!
        assert.ok(mid.moving && Math.abs(mid.to - (final.to + first.from) / 2) < 1e-9)
      }
      const answer = all.find((s) => s.id === 'reply')!
      const news = all.find((s) => s.id === 'bulletin')!
      assert.equal(Math.floor(answer.emission - BIRTH), Math.floor(trip.ready + delay + ly - BIRTH))
      assert.equal(news.emission, PIER)
      assert.equal(all.find((s) => s.id === 'drawing')!.emission, DRAWING)
    }
  }
})
