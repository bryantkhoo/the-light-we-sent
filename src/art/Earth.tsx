import { useLayoutEffect, useRef } from 'react'
import { field, clamp } from './terrain'
import land from '../data/land.json' with { type: 'json' }

// One-degree cell centres in west-to-east, north-to-south order.
const cells = Uint8Array.from(atob(land.lsb), (c) => c.charCodeAt(0))
export function isLand(lon: number, lat: number) {
  const i =
    Math.max(0, Math.min(179, Math.floor(90 - lat))) * land.w +
    ((Math.floor(lon + 180) + 360) % 360)
  return !!(cells[i >> 3] & (1 << (i & 7)))
}

// Same radius fraction, illumination and rim as the Atlas sphere. Only the
// coastline comes from a map. The relief, cloud cover and time of day are art.
let earth: ImageData | undefined
function drawEarth() {
  if (earth) return earth
  const size = 160
  const image = new ImageData(size, size)
  const paint = field(917)
  const { PI, sin, cos, sqrt, asin, atan2 } = Math
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const x = (i + 0.5 - size / 2) / (0.445 * size),
        y = (j + 0.5 - size / 2) / (0.445 * size)
      if (x * x + y * y > 1) continue
      const z = sqrt(1 - x * x - y * y)
      const lon = (atan2(x, z) * 180) / PI + 8,
        lat = (-asin(y) * 180) / PI
      const light = clamp(-0.794 * x - 0.466 * y + 0.39 * z)
      const ground = isLand(lon, lat)
      const texture = paint(x, y, z, 11, 3)
      const sand = lat > 12 && lat < 34 && lon > -22 && lon < 61
      const ice = Math.abs(lat) > 68 + 9 * texture
      const water = ground ? 0 : clamp(texture - 0.31)
      const cloud = clamp(
        (paint(x + 0.12 * sin(y * 12), y * 2 + 0.18 * cos(x * 8), z, 4, 4) - 0.505) * 6,
      )
      const base = ice
        ? [218, 226, 243]
        : ground
          ? sand
            ? [239, 185, 111]
            : [65, 143, 106]
          : [16, 64 + water * 62, 152 + water * 88]
      const rim = (1 - z) ** 4
      for (let channel = 0; channel < 3; channel++) {
        const v =
          (base[channel] * (0.69 + texture * 0.7) * (1 - cloud) + cloud * 251) *
            (0.21 + light * 0.85) +
          [10, 13, 34][channel] * (1 - light) +
          [83, 199, 254][channel] * rim
        image.data[(j * size + i) * 4 + channel] = Math.round(v / 8) * 8
      }
      image.data[(j * size + i) * 4 + 3] = 255
    }
  }
  return (earth = image)
}
export function Earth() {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    ref.current!.getContext('2d')!.putImageData(drawEarth(), 0, 0)
  }, [])
  return <canvas width={160} height={160} ref={ref} aria-hidden="true" />
}
