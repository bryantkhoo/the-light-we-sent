import { manifest, planetFor, type Planet } from '../data/catalogue'
import type { Target } from './campaign'

import { stream } from './random'
function hash(text: string) {
  let value = 2166136261
  for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 16777619)
  return value >>> 0
}

export type Material = 'rift-ice' | 'basalt' | 'giant'
export interface Model {
  release: string
  id: string
  generator: string
  family: Material
  relief: number
  craters: number
  storms: number
  clouds: number
  tilt: number
  cloudCover: number
  radius: number | null
  glow: number
  starWidth: number | null
  starK: number | null
  geometry: string
}

export const materials: Record<Material, [string, string]> = {
  'rift-ice': [
    'A shell of ice',
    'Dark fractures under drifting frost. We do not know what the ground is made of.',
  ],
  basalt: [
    'A world of basalt',
    'Wind-scoured rock and a rift catching the light. The ground and sky colours are imagined.',
  ],
  giant: [
    'A banded giant',
    'High winds stretch the clouds into ribbons. No solid surface is shown.',
  ],
}

export function buildModel(target: Target, seed: number, release = manifest.id): Model {
  const planet = planetFor(target)
  const p = planet?.properties
  const generator = manifest.scenery
  const prefix = [release, target.id, generator, seed].join('/')
  const pick = (key: string) => hash(prefix + '/' + key)
  const random = stream(pick('geometry'))
  const light = p?.pl_insol.value ?? null
  const giant =
    p && planet?.massMethod === 'Mass' && p.pl_bmasse.value !== null && p.pl_bmasse.value > 100
  const family: Material = giant ? 'giant' : light !== null && light < 1 ? 'rift-ice' : 'basalt'
  if (planet && planet.material !== family) throw new Error('Unreviewed material · ' + target.id)
  const starWidth =
    p?.st_rad.value && p.pl_orbsmax.value
      ? (2 * Math.asin((0.00465047 * p.st_rad.value) / p.pl_orbsmax.value) * 180) / Math.PI
      : null
  return {
    release,
    id: target.id,
    generator,
    family,
    relief: pick('relief'),
    craters: pick('craters'),
    clouds: pick('clouds'),
    storms: pick('storms'),
    tilt: (random() - 0.5) * 0.8,
    cloudCover: 0.1 + random() * 0.26,
    radius: p?.pl_rade.value ?? null,
    glow: light === null ? 0.8 : Math.min(1, Math.max(0.36, Math.sqrt(light))),
    starWidth,
    starK: p?.st_teff.value ?? null,
    geometry: 'Illustrative phase and tilt',
  }
}
export function diameter(radius: number | null, earthPixels: number) {
  return radius !== null && radius > 0 ? radius * earthPixels : null
}
export function gravity(p: Planet) {
  const { pl_bmasse: m, pl_rade: r } = p.properties
  if (p.massMethod !== 'Mass' || !m.value || !r.value || m.limit || r.limit) return null
  return {
    g: m.value / (r.value * r.value),
    estimated: m.status !== 'reported' || r.status !== 'reported',
  }
}
