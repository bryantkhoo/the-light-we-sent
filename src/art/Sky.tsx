import { useLayoutEffect, useRef } from 'react'
import { stream } from '../engine/random'
import { field } from './terrain'

// Stage art for correspondence only. Catalogue views replace this entire layer.
const backdrops = new Map<number, ImageData>()
function dust(seed: number) {
  if (backdrops.has(seed)) return backdrops.get(seed)!
  const width = 576,
    height = 324
  const image = new ImageData(width, height)
  const noise = field(931 + seed),
    random = stream(7431 + seed)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = x / width,
        v = y / height
      const d = v + 0.87 * u - 1.09
      if (Math.abs(d) > 0.38) continue
      const n = noise(u * 3, v * 2, 2.1, 6, 5)
      const cloud = noise(1.7 * u + n * 0.06, d * 4, 9, 2, 4)
      const swirl = d + 0.19 * (cloud - 0.55) + 0.1 * (n - 0.5)
      const streak = Math.exp(-180 * swirl ** 2)
      const mist = Math.exp(-41 * swirl ** 2)
      const light = Math.max(0, (n * 5 - 1.7) * cloud)
      const dark = 1 - Math.min(1, Math.exp(-1400 * (swirl - 0.02) ** 2) * 0.95)
      const alpha = (0.16 + light) * mist * dark
      const red = streak * light * 1.2 + random() * 0.24
      const i = (y * width + x) * 4
      image.data[i] = 49 + 89 * red
      image.data[i + 1] = 25 + 31 * red
      image.data[i + 2] = 103 + 42 * red
      image.data[i + 3] = Math.min(228, Math.floor(11 * alpha) * 24)
      if (random() < 0.025 * mist) {
        image.data[i] = 238
        image.data[i + 1] = 155
        image.data[i + 2] = 134
        image.data[i + 3] = 45 + random() * 175
      }
    }
  }
  backdrops.set(seed, image)
  return image
}
export function Sky({ quiet = false, seed = 0 }: { quiet?: boolean; seed?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const c = ref.current!.getContext('2d')!
    const w = 576,
      h = 324
    c.clearRect(0, 0, w, h)
    if (!quiet) c.putImageData(dust(seed), 0, 0)
    const rnd = stream(12 + seed)
    for (let i = 0; i < (quiet ? 58 : 915); i++) {
      const x = Math.floor(rnd() * w),
        y = Math.floor(rnd() * h),
        size = rnd()
      c.fillStyle = ['#f7f7ff', '#89ccff', '#ff946d', '#fff6c4', '#d4d1ff'][Math.floor(rnd() * 5)]
      c.globalAlpha = 0.11 + 0.84 * size ** 4
      c.fillRect(x, y, 1, 1)
      if (size > 0.98) {
        c.globalAlpha = 0.32
        c.fillRect(x - 1, y, 3, 1)
        c.fillRect(x, y - 1, 1, 3)
        c.globalAlpha = 0.1
        c.fillRect(x - 1, y - 1, 3, 3)
      }
    }
    c.globalAlpha = 1
  }, [quiet, seed])
  return <canvas ref={ref} width="576" height="324" className="sky" aria-hidden="true" />
}
