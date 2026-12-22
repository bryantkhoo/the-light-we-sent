import { stream as random } from '../engine/random'
import type { Reply } from '../engine/story'
type Rail = Reply['rail']

// A shared shoreline. Only the iron railing contributes a resonant tap.
export const rate = 22050
export const seconds = 13
export function synth(rail: Rail) {
  const rnd = random(3901)
  let bass = 0,
    mid = 0,
    hiss = 0
  const data = new Float32Array(rate * seconds)
  const swell = (t: number, start: number, rise: number, fall: number) => {
    const x = t - start
    return x < 0 ? 0 : (1 - Math.exp(-x / rise)) * Math.exp(-x / fall)
  }
  for (let i = 0; i < data.length; i++) {
    const t = i / rate,
      n = rnd() * 2 - 1
    bass = 0.976 * bass + 0.024 * n
    mid = 0.82 * mid + 0.18 * n
    hiss = 0.45 * hiss + 0.55 * n
    const coat =
      swell(t, 0.18, 0.02, 0.24) * 1.1 +
      swell(t, 0.49, 0.05, 0.45) * 1.8 +
      swell(t, 1.1, 0.025, 0.17)
    const surf =
      swell(t, 1.25, 1.3, 5) * 0.9 +
      swell(t, 2.3, 0.42, 1.65) * 0.75 +
      swell(t, 6.25, 0.95, 4.5) * 1.4 +
      swell(t, 8, 0.46, 2) +
      swell(t, 11.6, 0.8, 4)
    const d = t - 1.2
    const ring =
      d < 0 || rail === 'timber'
        ? 0
        : swell(d, 0, 0.002, 0.42) *
          (0.14 * Math.sin(2 * Math.PI * 970 * d) + 0.08 * Math.sin(2 * Math.PI * 2031 * d))
    data[i] = Math.tanh(
      (coat * (bass * 2.7 + mid * 0.34) + surf * (bass * 1.75 + mid * 0.19 + hiss * 0.045) + ring) *
        Math.min(1, (seconds - t) * 0.8),
    )
  }
  const peaks = Array.from({ length: 156 }, (_, i) => {
    let sum = 0
    const stride = Math.floor(data.length / 156)
    for (let j = 0; j < stride; j++) sum += data[i * stride + j] ** 2
    return Math.sqrt(sum / stride)
  })
  return { data, peaks }
}
