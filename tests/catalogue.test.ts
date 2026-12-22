import { test } from 'node:test'
import assert from 'node:assert/strict'
import { planets, manifest, validateRelease, stars, decode } from '../src/data/catalogue'
import raw from '../src/data/r001/planets.json' with { type: 'json' }
import {
  brighten,
  camera,
  direction,
  examples,
  homeDirection,
  project,
  star,
  vector,
} from '../src/engine/projection'
import { distance, origin, voyage } from '../src/engine/clock'
import { start, apply, archive, type Campaign, type Action } from '../src/engine/campaign'

test('Require positive, unambiguous Gaia distances and exact integer identifiers', () => {
  assert.equal(stars.length, 7346)
  assert.equal(new Set(stars.map((s) => s.id)).size, 7346)
  const id = '5853498713190525696'
  const valid = star([id, 80, 30, 200, 0.03, 9, null])
  assert.equal(valid.pc, 5)
  assert.equal(valid.color, null)
  assert.equal(valid.id, id)
  assert.throws(() => star([+id, 80, 30, 200, 0.03, 9, null]), /text/)
  for (const invalid of [null, 0, -5, Infinity, 3, NaN])
    assert.throws(() => star([id, 80, 30, invalid, 0.03, 9, null]), /Unusable/)
  assert.throws(() => star([id, 80, 30, 20, 1, 9, 0]), /Unusable/)
  assert.throws(() => decode({ format: 'gaia-le44', chunks: ['Cg=='] }), /Short/)
})

test('Release rejects missing evidence, mismatched references and faulty units', () => {
  assert.throws(() => validateRelease(manifest, raw.slice(0, 2), stars), /three distinct/)
  assert.throws(() => validateRelease({ ...manifest, minimumReader: 2 }, raw, stars), /Unsupported/)
  const missing = structuredClone(manifest)
  missing.sources = missing.sources.filter((s) => s.id !== 'kepler-q0')
  assert.throws(() => validateRelease(missing, raw, stars), /Missing source · kepler-q0/)
  const hashes = structuredClone(manifest)
  hashes.sha256['stars.json'] = ''
  assert.throws(() => validateRelease(hashes, raw, stars), /Incomplete release hashes/)
  const broken = structuredClone(raw)
  broken[0].properties.pl_orbper.url = ''
  assert.throws(() => validateRelease(manifest, broken, stars), /Missing source · proxima-b/)
  const wrong = structuredClone(raw)
  wrong[2].properties.pl_rade.unit = 'd'
  assert.throws(() => validateRelease(manifest, wrong, stars), /unit · gj-876-b/)
  const unknown = structuredClone(raw)
  unknown[0].hostId = raw[2].hostId
  assert.throws(() => validateRelease(manifest, unknown, stars), /Unreviewed host/)
  assert.ok(
    planets.every(
      (p) => p.properties.pl_rade.status === 'estimated' && p.properties.pl_rade.upper === null,
    ),
  )
})

test('Proxima reference, one Sun, no duplicate host and no Sun projected at home', () => {
  const near = planets[0]
  assert.equal(near.source.id, '5853498713190525696')
  assert.equal(near.ly.toFixed(5), '4.24646')
  const direction = homeDirection(near.source)
  assert.equal(direction.ra.toFixed(3), '37.392')
  assert.equal(direction.dec.toFixed(3), '62.676')
  assert.equal(brighten(4.83, 10, near.source.pc).toFixed(2), '0.40')
  for (const p of planets) {
    const view = { ...homeDirection(p.source), width: 480, height: 236, fov: 16 }
    const home = project(stars, view, origin)
    const there = project(stars, view, p.source.xyz, p.hostId)
    assert.equal(home.filter((s) => s.id === 'sun').length, 0)
    assert.equal(there.filter((s) => s.id === 'sun').length, 1)
    assert.ok(!there.some((s) => s.id === p.hostId))
    assert.ok(Math.abs(there.find((s) => s.id === 'sun')!.x - 240) < 1e-9)
    assert.equal(examples(home, there).length, 2)
    assert.deepEqual(there, project(stars, view, p.source.xyz, p.hostId))
  }
})

test('A transverse offset moves a nearer point more and leaves a star behind the camera invisible', () => {
  assert.throws(() => direction(origin))
  const view = { ra: 0, dec: 0, width: 480, height: 270, fov: 90 }
  const offset = camera(view, [0, 1, 0])
  assert.equal(offset([-20, 0, 0]), null)
  assert.equal(offset([0, 1, 0]), null)
  assert.ok(Math.abs(offset([2, 0, 0])!.x - 240) > Math.abs(offset([20, 0, 0])!.x - 240))
  assert.ok(Math.abs(distance(vector(241, 48, 4)) - 4) < 1e-12)
  assert.ok(Math.abs(brighten(10, 4, 2) - 8.49485) < 0.00001)
})

function commands(run: Campaign, actions: Action[]) {
  return actions.reduce(apply, run)
}
test('Three crossings have distinct clocks. Arrival and waiting each collect at most one drawing.', () => {
  const launch = commands(start('x', 17), [
    { type: 'moveOn' },
    { type: 'look' },
    { type: 'moveOn' },
    { type: 'look' },
    { type: 'toggle', world: 'earth' },
    { type: 'toggle', world: 'earth' },
    { type: 'reference', band: 1 },
    { type: 'moveOn' },
  ])
  assert.equal(launch.stage, 'map')
  const dates = planets.map(({ id, ly }) => {
    const cruise = commands(launch, [{ type: 'select', id }, { type: 'launch' }])
    assert.deepEqual(archive(cruise), [])
    const land = apply(cruise, { type: 'land' })
    const trip = voyage(ly)
    assert.equal(land.year, trip.arrival)
    assert.equal(archive(land).length, trip.drawing <= trip.arrival ? 1 : 0)
    const ready = commands(land, [{ type: 'receive' }, { type: 'receive' }, { type: 'land' }])
    assert.equal(archive(ready).length, 1)
    assert.deepEqual(ready.keepsakes, ['drawing'])
    assert.equal(ready.year, trip.ready)
    return +ready.year.toFixed(2)
  })
  assert.deepEqual(dates, [2252.25, 2259.01, 2276.19])
})
