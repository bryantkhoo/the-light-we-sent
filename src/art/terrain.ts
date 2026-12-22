import { stream } from '../engine/random'
import type { Model } from '../engine/worlds'

// Object-space value noise. A spherical domain keeps the seam and poles continuous.
const TAU = Math.PI * 2
const lerp = (a: number, b: number, f: number) => a + (b - a) * f
const fade = (t: number) => t * t * (3 - 2 * t)
export const clamp = (t: number) => Math.max(0, Math.min(1, t))
export function field(seed: number) {
  const rand = stream(seed)
  const noise = Float32Array.from({ length: 64 * 64 * 64 }, rand)
  function n(x: number, y: number, z: number) {
    const ix = Math.floor(x),
      iy = Math.floor(y),
      iz = Math.floor(z)
    const a = ix & 63,
      b = (ix + 1) & 63,
      c = (iy & 63) << 6,
      d = ((iy + 1) & 63) << 6,
      e = (iz & 63) << 12,
      f = ((iz + 1) & 63) << 12
    const u = fade(x - ix),
      v = fade(y - iy),
      w = fade(z - iz)
    return lerp(
      lerp(
        lerp(noise[a + c + e], noise[b + c + e], u),
        lerp(noise[a + d + e], noise[b + d + e], u),
        v,
      ),
      lerp(
        lerp(noise[a + c + f], noise[b + c + f], u),
        lerp(noise[a + d + f], noise[b + d + f], u),
        v,
      ),
      w,
    )
  }
  return (x: number, y: number, z: number, scale = 1, octaves = 5) => {
    let a = 0,
      g = 0.51
    for (let i = 0; i < octaves; i++) {
      a += g * n(x * scale + 19, y * scale + 27, z * scale + 8)
      scale *= 2.07
      g *= 0.51
    }
    return a
  }
}
export const W = 512,
  H = 256
export type Texture = { height: Float32Array; detail: Float32Array; clouds: Float32Array }
function pits(seed: number) {
  const rand = stream(seed)
  return Array.from({ length: 24 }, (_, i) => {
    const lat = i === 0 ? -0.23 + rand() * 0.28 : Math.asin(rand() * 2 - 1),
      lon = i === 0 ? -0.3 + rand() * 0.18 : rand() * TAU
    const size = i === 0 ? 0.19 : i < 7 ? 0.07 + rand() * 0.1 : rand() * 0.06 + 0.026
    return [
      Math.sin(lon) * Math.cos(lat),
      Math.sin(lat),
      Math.cos(lon) * Math.cos(lat),
      1 / (size * size),
    ]
  })
}

export function terrain(m: Model): Texture {
  const rock = field(m.relief),
    mist = field(m.clouds),
    storm = stream(m.storms),
    plate = field(m.craters)
  const pitsList = pits(m.craters)
  const height = new Float32Array(W * H)
  const detail = new Float32Array(W * H)
  const clouds = new Float32Array(W * H)
  const whirlpools = Array.from({ length: 11 }, (_, i) => [
    i === 0 ? 0.28 : (storm() - 0.5) * TAU,
    i === 0 ? 0.22 : (storm() - 0.5) * 2.75,
    i === 0 ? 0.3 : 0.05 + storm() * 0.13,
    storm() > 0.5 ? 1 : -1,
  ])
  const skew = (storm() - 0.5) * 0.4
  for (let v = 0; v < H; v++) {
    const lat = ((v + 0.5) / H - 0.5) * Math.PI
    const y = Math.sin(lat),
      r = Math.cos(lat)
    for (let u = 0; u < W; u++) {
      const i = v * W + u
      const lon = (u / W - 0.5) * TAU
      const x = r * Math.sin(lon),
        z = r * Math.cos(lon)
      const broad = rock(x, y, z, 2.3)
      const wrinkle = rock(z, x, y, 7, 4)
      const grain = rock(x, y, z, 88, 3)
      if (m.family === 'giant') {
        // Soft vortices advect latitude through the bands, with nested eyes.
        let t = lat,
          eye = 0
        for (const [a, b, size, dir] of whirlpools) {
          const u = lon - a
          const dx = (u - TAU * Math.round(u / TAU)) * r * 0.62
          const dy = lat - b
          const r2 = (dx * dx + dy * dy) / (size * size)
          if (r2 > 5) continue
          const f = Math.exp(-r2),
            angle = dir * 6.5 * f
          t += dy * (Math.cos(angle) - 1) + dx * Math.sin(angle)
          eye += f * Math.cos(8 * r2)
        }
        const flow = mist(x, t * 8 + wrinkle * 0.34, z, 4)
        const p = t + (0.13 * broad + 0.039 * wrinkle + 0.027 * flow - 0.102)
        const swirls =
          Math.sin(p * 22 + skew + Math.sin(p * 11)) * 1.2 +
          Math.sin(p * 60) +
          0.42 * Math.cos(p * 132)
        height[i] = clamp(0.5 + swirls * 0.11 + (flow - 0.5) * 0.62 + eye * 0.27)
        detail[i] = eye
        clouds[i] = flow
      } else {
        const x1 = x + (wrinkle - 0.5) * 0.11,
          y1 = y + (broad - 0.5) * 0.16,
          z1 = z + (grain - 0.5) * 0.024
        const ridges = 1 - Math.abs(rock(x1, y1, z1, 12) * 2 - 1)
        const cliff = plate(x1, y1, z1, 4)
        const lines = Math.abs(cliff - 0.51)
        const frost = mist(z, y + wrinkle * 0.14, x, 3.4)
        clouds[i] = clamp((frost - 0.42) * 3.2)
        if (m.family === 'rift-ice') {
          const cracks = Math.abs(plate(x, y, z, 10, 3) - 0.46)
          detail[i] = Math.max(1 - lines * 60, (1 - cracks * 110) * 0.45)
          height[i] = clamp(
            (broad - 0.45) * 1.25 +
              0.42 +
              ridges * 0.24 +
              (grain - 0.5) * 0.16 -
              lines * 0.21 -
              Math.max(0, detail[i]) * 0.55,
          )
        } else {
          let crater = 0
          for (const [px, py, pz, inv] of pitsList) {
            const d = (2 - 2 * (x * px + y * py + z * pz)) * inv
            if (d < 1.6)
              crater += d < 0.84 ? -0.13 + 0.18 * d ** 3 : 0.145 * Math.exp(-((d - 1) ** 2) * 35)
          }
          const rough = rock(x1 * 1.6, y1 * 2.5, z1 * 2, 5, 4)
          const dunes = Math.sin(74 * y + rough * 13 + broad * 10 + cliff * 14) * 0.027
          const shelf = fade(clamp((cliff + 0.14 * wrinkle - 0.53) * 10))
          const level =
            broad * 0.43 + wrinkle * 0.19 + (rough - 0.5) * 0.24 + dunes + 0.14 + shelf * 0.095
          height[i] = clamp(Math.round(level * 22) / 22 + crater + (grain - 0.5) * 0.032)
          detail[i] = clamp(1 - lines * 66) * clamp((0.62 - broad) * 6)
        }
      }
    }
  }
  return { height, detail, clouds }
}
