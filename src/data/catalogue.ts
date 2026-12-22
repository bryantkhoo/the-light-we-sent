import raw from './r001/planets.json' with { type: 'json' }
import rows from './r001/stars.json' with { type: 'json' }
import metadata from './r001/manifest.json' with { type: 'json' }
import { star, type Star } from '../engine/projection'
import type { Target } from '../engine/campaign'
import type { Route } from '../engine/evidence'

export interface Property {
  id: string
  value: number | null
  unit: string
  upper: number | null
  lower: number | null
  limit: number | null
  status: string
  credit: string | null
  url: string | null
}
export const fields = {
  sy_dist: ['Archive distance', 'pc'],
  pl_orbper: ['Period', 'd'],
  pl_orbsmax: ['Orbit size', 'au'],
  pl_orbeccen: ['Eccentricity', '1'],
  pl_rade: ['Radius', 'R⊕'],
  pl_bmasse: ['Mass', 'M⊕'],
  pl_insol: ['Incident light', 'S⊕'],
  pl_eqt: ['Equilibrium temperature', 'K'],
  st_teff: ['Star temperature', 'K'],
  st_rad: ['Star radius', 'R☉'],
} as const
export type Key = keyof typeof fields
export interface Planet extends Target {
  hostId: string
  nasaId: string
  method: string
  massMethod: string
  material: string
  properties: Record<Key, Property>
  source: Star
}
export const manifest = metadata
export const LY = metadata.pcToLy
export function decode(data: typeof rows) {
  if (data.format !== 'gaia-le44') throw new Error('Unrecognised star format')
  const output: Star[] = []
  for (const chunk of data.chunks) {
    const bytes = new DataView(Uint8Array.from(atob(chunk), (c) => c.charCodeAt(0)).buffer)
    if (bytes.byteLength % 44) throw new Error('Short Gaia record')
    for (let i = 0; i < bytes.byteLength; i += 44) {
      const color = bytes.getFloat32(i + 40, true)
      output.push(
        star([
          bytes.getBigUint64(i, true).toString(),
          bytes.getFloat64(i + 8, true),
          bytes.getFloat64(i + 16, true),
          bytes.getFloat64(i + 24, true),
          bytes.getFloat32(i + 32, true),
          bytes.getFloat32(i + 36, true),
          Number.isNaN(color) ? null : color,
        ]),
      )
    }
  }
  return output
}
export const stars = decode(rows)
const aliases: Record<string, string> = {
  'proxima-b': '5853498713190525696',
  'ross-128-b': '3796072592206250624',
  'gj-876-b': '2603090003484152064',
}
const keys = Object.keys(fields) as Key[]
export function validateRelease(
  meta: typeof metadata,
  planets: typeof raw,
  catalogue: Star[],
): Planet[] {
  if (
    meta.id !== 'r001' ||
    meta.schema !== 1 ||
    meta.minimumReader > 1 ||
    meta.pcToLy !== 3.26156 ||
    meta.epoch !== 'ICRS J2016.0' ||
    meta.simulation !== 'radial-1' ||
    meta.story !== 'first-light-1' ||
    meta.scenery !== 'worlds-1'
  )
    throw new Error('Unsupported release · ' + meta.id)
  const expectedFiles = ['kepler.json', 'planets.json', 'stars.json'] as const
  if (
    !meta.sha256 ||
    Object.keys(meta.sha256).length !== expectedFiles.length ||
    expectedFiles.some((file) => !/^[0-9a-f]{64}$/.test(meta.sha256[file]))
  )
    throw new Error('Incomplete release hashes')
  for (const id of ['gaia-dr3', 'pscomppars', 'kepler-q0']) {
    const source = meta.sources.find((s) => s.id === id)
    if (
      !source?.credit ||
      !source.terms?.startsWith('https://') ||
      !source.query ||
      !source.retrievedUTC ||
      !/^[0-9a-f]{64}$/.test(source.sourceSha256) ||
      !source.endpoint.startsWith('https://') ||
      (id !== 'kepler-q0' && !source.doi)
    )
      throw new Error('Missing source · ' + id)
  }
  const ids = new Map(catalogue.map((s) => [s.id, s]))
  if (ids.size !== catalogue.length || catalogue.length !== meta.starCount)
    throw new Error('Incomplete or duplicate Gaia sample · ' + meta.id)
  if (planets.length !== 3 || new Set(planets.map((p) => p.id)).size !== 3)
    throw new Error('First Light needs three distinct routes')
  const checked = planets
    .map((p) => {
      const source = ids.get(p.hostId)
      if (!source || aliases[p.id] !== p.hostId) throw new Error('Unreviewed host · ' + p.id)
      for (const key of keys) {
        const v: Property = p.properties[key]
        if (!v || v.id !== p.id + ':' + key || v.unit !== fields[key][1])
          throw new Error('Wrong field or unit · ' + p.id + ':' + key)
        if (v.value === null && v.status === 'unknown') continue
        if (!v.credit || !v.url?.startsWith('https://')) throw new Error('Missing source · ' + v.id)
        if (
          v.value === null ||
          !Number.isFinite(v.value) ||
          v.value < 0 ||
          (key !== 'pl_orbeccen' && v.value === 0) ||
          (v.upper !== null && v.upper < 0) ||
          (v.lower !== null && v.lower > 0) ||
          ![null, 0, 1, -1].includes(v.limit)
        )
          throw new Error('Invalid value or limits · ' + v.id)
      }
      if (!p.properties.pl_orbper.value || !p.properties.sy_dist.value || !p.method || !p.material)
        throw new Error('Missing evidence · ' + p.id)
      return { ...p, route: p.route as Route, source, ly: source.pc * meta.pcToLy }
    })
    .sort((a, b) => a.ly - b.ly)
  if (checked.map((p) => p.route).join(',') !== 'near,middle,far')
    throw new Error('Route order needs review · ' + meta.id)
  return checked
}
export const planets = validateRelease(metadata, raw, stars)
export function planetFor(target: Target) {
  return planets.find((p) => p.id === target.id)
}
export function destination(p: Planet): Target {
  const { id, name, host, ly, route } = p
  return { id, name, host, ly, route }
}
export const challenges: Record<Route, [string, string]> = {
  near: ['What lies in the gap?', 'One region of the spectrum is obscured.'],
  middle: ['Will a faint mark return?', 'One mark rises above the noise.'],
  far: ['Could two marks belong together?', 'Compare two marks with a missing region.'],
}
