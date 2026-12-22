// Convert the 1:110m public domain Natural Earth land polygons into one bit per cell.
// curl -fL https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_110m_land.geojson -o /tmp/land.json
// node scripts/land-mask.mjs /tmp/land.json
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const bytes = readFileSync(process.argv[2])
const sha256 = createHash('sha256').update(bytes).digest('hex')
if (sha256 !== '9e0729ee253ca7d7a5c4ae9395fb1902264c5377c52e224d13dd85010e2835d9')
  throw new Error('Expected Natural Earth land v5.1.2')
const w = 360,
  h = 180
const bits = Buffer.alloc((w * h) / 8)
for (const { geometry } of JSON.parse(bytes).features) {
  const polys = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
  for (const polygon of polys) {
    for (let y = 0; y < h; y++) {
      const lat = 89.5 - y
      const lons = []
      for (const ring of polygon) {
        for (let k = 1; k < ring.length; k++) {
          const [a, b] = ring[k - 1],
            [c, d] = ring[k]
          if (b > lat !== d > lat) lons.push(a + ((c - a) * (lat - b)) / (d - b))
        }
      }
      lons.sort((a, b) => a - b)
      for (let x = 0; x < w; x++) {
        const lon = x - 179.5
        if (lons.filter((l) => l < lon).length % 2) {
          const i = y * w + x
          bits[i >> 3] |= 1 << (i & 7)
        }
      }
    }
  }
}
writeFileSync(
  new URL('../src/data/land.json', import.meta.url),
  JSON.stringify({ sha256, w, h, lsb: bits.toString('base64') }) + '\n',
)
