import { distance, origin, type Vec } from './clock'
const D = Math.PI / 180
export interface Star {
  id: string
  ra: number
  dec: number
  parallax: number
  error: number
  g: number
  color: number | null
  pc: number
  xyz: Vec
}
export interface Direction {
  ra: number
  dec: number
}
export interface View extends Direction {
  fov: number
  width: number
  height: number
}
export interface Point {
  id: string
  x: number
  y: number
  pc: number
  g: number
  color: number | null
}

export function vector(ra: number, dec: number, pc: number): Vec {
  const r = Math.cos(dec * D) * pc
  return [Math.cos(ra * D) * r, Math.sin(ra * D) * r, Math.sin(dec * D) * pc]
}
export function direction([x, y, z]: Vec): Direction {
  if (x === 0 && y === 0 && z === 0) throw new Error('No sightline at the origin')
  return { ra: (Math.atan2(y, x) / D + 360) % 360, dec: Math.atan2(z, Math.hypot(x, y)) / D }
}
export function star(row: readonly (string | number | null)[]): Star {
  const [id, ...ns] = row
  if (typeof id !== 'string' || !/^\d{1,20}$/.test(id))
    throw new Error('Gaia source_id must be text')
  const [ra, dec, parallax, error, g, color] = ns as number[]
  if (
    row.length !== 7 ||
    ![ra, dec, parallax, error, g].every(Number.isFinite) ||
    ra < 0 ||
    ra >= 360 ||
    Math.abs(dec) > 90 ||
    error <= 0 ||
    parallax <= 5 ||
    parallax / error <= 20 ||
    !(color === null || Number.isFinite(color))
  )
    throw new Error('Unusable Gaia position or brightness · ' + id)
  const pc = 1000 / parallax
  return { id, ra, dec, parallax, error, g, color, pc, xyz: vector(ra, dec, pc) }
}
export const brighten = (g: number, pc: number, atPc: number) => g + 5 * Math.log10(atPc / pc)
export const homeDirection = (s: Star) => ({ ra: (s.ra + 180) % 360, dec: -s.dec })

// Gnomonic projection. North is up and increasing right ascension is left.
export function camera(view: View, observer: Vec) {
  const { ra, dec, fov, width, height } = view
  const sin = Math.sin(ra * D),
    cos = Math.cos(ra * D),
    s = Math.sin(dec * D),
    c = Math.cos(dec * D)
  const f = width / 2 / Math.tan((fov * D) / 2)
  return (xyz: Vec) => {
    const x = xyz[0] - observer[0],
      y = xyz[1] - observer[1],
      z = xyz[2] - observer[2]
    const along = cos * x + sin * y,
      forward = along * c + z * s
    if (forward < 1e-9) return null
    const px = width / 2 + (f * (sin * x - cos * y)) / forward
    const py = height / 2 - (f * (z * c - along * s)) / forward
    if (px < 0 || px >= width || py < 0 || py >= height) return null
    return { x: px, y: py, pc: Math.hypot(x, y, z) }
  }
}
export function project(stars: readonly Star[], view: View, observer: Vec, hostId?: string) {
  const toPoint = camera(view, observer)
  const points: Point[] = []
  for (const star of stars) {
    if (star.id === hostId) continue
    const pos = toPoint(star.xyz)
    if (!pos) continue
    points.push({ ...pos, id: star.id, g: brighten(star.g, star.pc, pos.pc), color: star.color })
  }
  // G for Gaia sources. The Sun uses a separate visual magnitude approximation.
  const sun = distance(observer) > 0 ? toPoint(origin) : null
  if (sun) points.push({ ...sun, id: 'sun', g: brighten(4.83, 10, sun.pc), color: 0.82 })
  return points
}
export function shift(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}
export function examples(here: Point[], there: Point[]) {
  // Choose two stars with similar initial off-axis angles for a fair comparison.
  const at = new Map(there.map((s) => [s.id, s]))
  const pairs = here
    .filter((p) => at.has(p.id))
    .map((p) => ({ a: p, b: at.get(p.id)! }))
    .sort((a, b) => a.a.pc - b.a.pc)
  const near = pairs.find((pair) => shift(pair.a, pair.b) > 1)
  if (!near) return []
  const far = pairs.findLast(
    (pair) => shift(pair.a, pair.b) < shift(near.a, near.b) * 0.35 && pair.a.pc > near.a.pc * 2,
  )
  return far ? [near, far] : []
}
