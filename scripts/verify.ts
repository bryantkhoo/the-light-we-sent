import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { manifest, planets, stars } from '../src/data/catalogue'
import { kepler, photometry, dips } from '../src/engine/kepler'
import { readBackup } from '../src/engine/backup'

for (const [file, checksum] of Object.entries(manifest.sha256)) {
  const bytes = readFileSync(new URL('../src/data/' + manifest.id + '/' + file, import.meta.url))
  if (createHash('sha256').update(bytes).digest('hex') !== checksum)
    throw new Error('Release checksum mismatch · ' + file)
}
if (
  !kepler.product ||
  kepler.url !== manifest.sources.find((s) => s.id === 'kepler-q0')?.endpoint ||
  photometry.length !== 476 ||
  dips.length !== 4
)
  throw new Error('Missing or inconsistent Kepler calibration')
const sample = readBackup(
  readFileSync(new URL('../docs/examples/meridian.json', import.meta.url), 'utf8'),
)
if (sample.journal || sample.release !== 'practice-1' || sample.stage !== 'transit')
  throw new Error('Unexpected sample journey')
console.log(manifest.id, planets.length, 'routes and', stars.length, 'Gaia sources checked.')
