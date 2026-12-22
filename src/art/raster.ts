import { clamp, H, W, type Texture } from './terrain'
import type { Model } from '../engine/worlds'

type RGB = readonly [number, number, number]
const colors = {
  'rift-ice': [
    [22, 42, 71],
    [22, 73, 107],
    [60, 131, 151],
    [97, 172, 182],
    [152, 200, 210],
    [193, 218, 218],
    [231, 244, 239],
    [255, 250, 227],
  ],
  basalt: [
    [35, 28, 47],
    [56, 43, 64],
    [85, 56, 69],
    [121, 70, 74],
    [169, 99, 76],
    [207, 130, 86],
    [234, 160, 106],
    [243, 186, 144],
  ],
  giant: [
    [36, 37, 69],
    [54, 54, 98],
    [84, 84, 130],
    [127, 118, 162],
    [184, 143, 163],
    [225, 161, 133],
    [255, 199, 140],
    [255, 225, 187],
  ],
} as const
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const pi = Math.PI
function channel(
  index: number,
  base: RGB,
  lit: number,
  sky: RGB,
  haze: number,
  edge: RGB,
  rim: number,
  shadow: RGB,
  offset: number,
) {
  const v =
    base[index] * lit + sky[index] * haze + edge[index] * rim + shadow[index] * (1 - lit * 0.86)
  return Math.max(0, Math.min(255, Math.round(v / 7 + offset) * 7))
}

export const texturePhase = (year: number) => Math.floor((year - 2200) * 6.31) & (W - 1)

// Orthographic projection of the visible hemisphere. Cache UVs and illumination across drags.
export function geometry(m: Model, size: number) {
  const count = size * size
  const longitude = new Float32Array(count),
    latitude = new Int32Array(count),
    diffuse = new Float32Array(count)
  const haze = new Float32Array(count),
    rim = new Float32Array(count)
  const cr = Math.cos(m.tilt),
    sr = Math.sin(m.tilt)
  const radius = size * 0.445
  const falloff = 3.8 + (m.starWidth ?? 1) * 0.3
  for (let py = 0; py < size; py++)
    for (let px = 0; px < size; px++) {
      const i = px + py * size
      const x = (px + 0.5 - size * 0.5) / radius,
        y = (py + 0.5 - size * 0.5) / radius
      const r2 = x * x + y * y
      const light = -0.794 * x - 0.466 * y
      if (r2 > 1) {
        latitude[i] = -1
        if (r2 < 1.23) haze[i] = Math.exp(-24 * (r2 - 1)) * clamp(light) ** 3 * 0.8
        continue
      }
      const z = Math.sqrt(1 - r2)
      const cosine = light + 0.39 * z
      const lon = Math.atan2(x * cr + y * sr, z)
      const lat = Math.asin(y * cr - x * sr)
      longitude[i] = W * (0.5 + lon / (2 * pi))
      latitude[i] = Math.max(0, Math.min(H - 1, Math.floor(H * (0.5 + lat / pi))))
      diffuse[i] = cosine
      haze[i] = (0.29 + 0.55 * clamp(light)) * Math.exp(-falloff * z)
      rim[i] = Math.exp(-11 * z) * clamp(0.33 + cosine) ** 1.6
    }
  return { size, longitude, latitude, diffuse, haze, rim }
}

export function raster(
  m: Model,
  t: Texture,
  geo: ReturnType<typeof geometry>,
  year: number,
  angle: number,
  rgba: Uint8ClampedArray,
) {
  const { size, longitude, latitude, diffuse, haze, rim } = geo
  const ice = m.family === 'rift-ice',
    giant = m.family === 'giant'
  const palette = colors[m.family]
  const sky: RGB = ice ? [85, 211, 255] : giant ? [255, 175, 115] : [255, 115, 53]
  const shadow: RGB = ice ? [8, 14, 38] : giant ? [11, 11, 37] : [17, 9, 33]
  const edge: RGB = [255, 224, 152]
  const shift = (angle / 360) * W
  const phase = texturePhase(year)
  const red = 1 + clamp((4600 - (m.starK ?? 4000)) / 1800) * 0.16
  for (let i = 0; i < latitude.length; i++) {
    const px = i % size,
      py = Math.floor(i / size)
    const n = i * 4
    const offset = (bayer[(px & 3) + 4 * (py & 3)] / 16 - 0.5) * 0.76
    if (latitude[i] < 0) {
      rgba[n] = sky[0]
      rgba[n + 1] = sky[1]
      rgba[n + 2] = sky[2]
      rgba[n + 3] = Math.floor(haze[i] * 175)
      continue
    }
    const u = longitude[i] + shift + W
    const x = Math.floor(u) & (W - 1),
      y = latitude[i] * W
    const tex = x + y
    const h = t.height[tex]
    const cloud = t.clouds[((x + phase) & (W - 1)) + y]
    const slope = giant
      ? 0
      : (t.height[y + ((x + 1) & (W - 1))] - t.height[y + ((x - 1) & (W - 1))]) * 0.92 +
        ((t.height[tex + W] ?? h) - (t.height[tex - W] ?? h)) * 0.51
    const direct = diffuse[i]
    const lum = clamp((direct + 0.24) * 3.2)
    const shade = clamp(0.09 + lum * (0.15 + 0.76 * Math.sqrt(clamp(direct + 0.08)) + slope * 1.8))
    const brightness = shade * ((ice ? 0.75 : 0.87) + m.glow * 0.18)
    const altitude = clamp((h - 0.5) * (ice ? 1.55 : giant ? 1.3 : 2.55) + 0.47 + offset * 0.1)
    const base = palette[Math.min(7, Math.floor(8 * altitude))]
    const decal = t.detail[tex]
    const fleck = giant
      ? Math.max(0, decal - 0.18) * 150
      : ice
        ? Math.max(0, decal) * 85
        : decal * 235
    const cloudMix = giant ? 0.23 * (cloud - 0.45) : clamp((cloud - 0.37) * 2.25) * m.cloudCover
    const veil = cloudMix * brightness * 190
    const hazeLevel = haze[i] * (0.52 + 0.48 * m.glow)
    const edgeLevel = rim[i] * 1.46
    rgba[n] =
      channel(0, base, brightness * red, sky, hazeLevel, edge, edgeLevel, shadow, offset) +
      veil +
      (ice ? 0 : fleck)
    rgba[n + 1] =
      channel(1, base, brightness * 0.99, sky, hazeLevel, edge, edgeLevel, shadow, offset) +
      veil +
      fleck * (ice ? 0.7 : 0.34)
    rgba[n + 2] =
      channel(
        2,
        base,
        brightness * (ice ? 0.98 : 0.88),
        sky,
        hazeLevel,
        edge,
        edgeLevel,
        shadow,
        offset,
      ) +
      veil +
      fleck * (ice ? 1 : 0.09)
    rgba[n + 3] = 255
  }
}
