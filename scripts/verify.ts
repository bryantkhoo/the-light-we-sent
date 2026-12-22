import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { manifest, planets, stars } from '../src/data/catalogue'

for (const [file, checksum] of Object.entries(manifest.sha256)) {
  const bytes = readFileSync(new URL('../src/data/' + manifest.id + '/' + file, import.meta.url))
  if (createHash('sha256').update(bytes).digest('hex') !== checksum)
    throw new Error('Release checksum mismatch · ' + file)
}
console.log(manifest.id, planets.length, 'routes and', stars.length, 'Gaia sources checked.')
