// Authoring inputs for the independent Spark build. No stellar coordinates,
// measured values, FITS samples or private campaign state belong here.
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { fields, manifest, planets } from '../src/data/catalogue'
import { practice } from '../src/data/practice'
import { BIRTH, CRUISE, DRAWING, LAUNCH, PIER, WINDOW, preview } from '../src/engine/clock'
import { readings, templates, threshold, supported } from '../src/engine/evidence'
import { alignKepler, dips } from '../src/engine/kepler'

const output = new URL('../lakehouse/src/tlws_lake/flight.json', import.meta.url)
const { sha256, sources, starCount, ...reader } = manifest
const hash = createHash('sha256')
  .update(readFileSync(new URL('../src/data/r001/manifest.json', import.meta.url)))
  .digest('hex')
const specification = {
  reader,
  sources,
  units: Object.fromEntries(Object.entries(fields).map(([id, [, unit]]) => [id, unit])),
  targets: planets.map(({ id, name, nasaId, hostId, route, material }) => ({
    id,
    name,
    nasaId,
    hostId,
    route,
    material,
  })),
  simulation: {
    clock: { LAUNCH, CRUISE, BIRTH, DRAWING, PIER, WINDOW },
    practice,
    readings,
    templates,
    threshold,
  },
  // These assertions are deliberately independent of Python's transformations.
  expected: {
    starCount,
    hashes: { ...sha256, 'manifest.json': hash },
    kepler: { dips: dips.length, days: alignKepler() },
    outcomes: planets.map(({ route, ly }) => {
      const [first, second] = readings[route]
      return {
        route,
        now: preview(ly, false),
        wait: preview(ly, true),
        findings: [supported(first), supported(second, first)],
      }
    }),
  },
}
const payload = JSON.stringify(specification, null, 2) + '\n'
if (process.argv.includes('--write')) writeFileSync(output, payload)
else if (readFileSync(output, 'utf8') !== payload)
  throw new Error('Flight specification changed. Review npm run lake:contract before publishing.')
