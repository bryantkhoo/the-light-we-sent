import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildModel, diameter, gravity } from '../src/engine/worlds'
import { planets } from '../src/data/catalogue'
import { terrain } from '../src/art/terrain'
import { geometry, raster, texturePhase } from '../src/art/raster'

test('Radius, gravity, geometry and model lineage remain separate', () => {
  assert.equal(diameter(2, 82), 164)
  assert.equal(diameter(null, 82), null)
  assert.equal(diameter(0, 82), null)
  assert.equal(gravity(planets[0]), null)
  assert.equal(gravity(planets[1]), null)
  assert.ok(gravity(planets[2])!.estimated)
  const models = planets.map((p) => buildModel(p, 9))
  assert.deepEqual(
    models.map((m) => m.family),
    ['rift-ice', 'basalt', 'giant'],
  )
  assert.equal(new Set(models.map((m) => m.craters)).size, 3)
  for (const p of planets) {
    const a = buildModel(p, 7),
      b = buildModel(p, 10)
    assert.equal(a.radius, b.radius)
    assert.equal(a.starWidth, b.starWidth)
    assert.notEqual(a.clouds, b.clouds)
    assert.deepEqual(buildModel(p, 7), a)
  }
})

test('World is reproducible at a given angle, weather moves across fixed relief', () => {
  const m = buildModel(planets[1], 981)
  const t = terrain(m)
  const g = geometry(m, 96)
  const snapshot = t.height.slice()
  const pixels = (year: number, angle: number) => {
    const data = new Uint8ClampedArray(96 * 96 * 4)
    raster(m, t, g, year, angle, data)
    return data
  }
  const a = pixels(2260, 0)
  assert.deepEqual(a, pixels(2260, 360))
  assert.notDeepEqual(a, pixels(2260, 90))
  assert.notDeepEqual(a, pixels(2268, 0))
  assert.notEqual(texturePhase(2260), texturePhase(2268))
  assert.deepEqual(t.height, snapshot)
  assert.deepEqual(terrain(m), t)
})

test('Orbit preview advances in equal time and slows down at apoapsis', async () => {
  const { orbitPoint } = await import('../src/engine/orbit')
  for (const e of [0, 0.116, 0.82]) {
    const a = orbitPoint(0, e),
      b = orbitPoint(0.5, e)
    assert.ok(Math.abs(a.radius - (1 - e)) < 1e-10)
    assert.ok(Math.abs(b.radius - (1 + e)) < 1e-10)
    assert.deepEqual(a, orbitPoint(1, e))
    if (e) assert.ok(Math.abs(orbitPoint(0.02, e).y) > Math.abs(orbitPoint(0.52, e).y))
    for (let k = 0; k < 25; k++) {
      const { x, y, radius } = orbitPoint(k / 25, e)
      assert.ok(Math.abs(x * x + (y * y) / (1 - e * e) - 1) < 1e-9)
      assert.ok(Math.abs(Math.hypot(x - e, y) - radius) < 1e-9)
    }
  }
  assert.throws(() => orbitPoint(0.5, 1))
})

test('One-degree Earth data distinguish land and ocean on both sides of the date line', async () => {
  const { isLand } = await import('../src/art/Earth')
  assert.ok(isLand(18, 24))
  assert.ok(isLand(130, -25))
  assert.ok(!isLand(-30, 0))
  assert.ok(!isLand(-179, 0))
  assert.ok(!isLand(179, 0))
})
