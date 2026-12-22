import { useMemo } from 'react'
import type { Model } from '../engine/worlds'
import { Layer, type Paint } from './Motion'
import { bloom } from './Highlights'
import { field } from './terrain'
import { stream } from '../engine/random'

const { PI, sin, cos, floor, round, sqrt, atan2 } = Math
const tau = PI * 2

// Project a rotating temperature texture onto the hemisphere. Limb darkening
// uses the cosine of the angle to the viewer. Spots, loops and speed are illustrative.
function photosphere(temperature: number, seed: number): Paint {
  const noise = field(seed),
    random = stream(seed)
  const columns = 288,
    rows = 144
  const map = new Float32Array(columns * rows)
  for (let y = 0; y < rows; y++) {
    const latitude = (y / rows - 0.5) * PI
    const r = cos(latitude),
      v = sin(latitude)
    for (let x = 0; x < columns; x++) {
      const longitude = (x * tau) / columns
      const u = sin(longitude) * r,
        w = cos(longitude) * r
      const cell = noise(u, v, w, 18, 3)
      const belt = noise(u, v, w, 3, 4)
      const patch = noise(u, v, w, 6, 3)
      map[x + y * columns] = 0.63 + cell * 0.34 + belt * 0.28 - Math.max(0, patch - 0.67) * 1.95
    }
  }
  const disk = new ImageData(192, 192)
  const pixels: { i: number; x: number; y: number; shade: number }[] = []
  const radius = 42
  for (let y = -radius; y <= radius; y++) {
    for (let x = -radius; x <= radius; x++) {
      if (x * x + y * y > radius ** 2) continue
      const z = sqrt(radius ** 2 - y * y - x * x)
      const lat = floor((0.5 + Math.asin(y / radius) / PI) * (rows - 1))
      const lon = floor((0.5 + atan2(x, z) / tau) * columns)
      const i = (x + 96 + (y + 96) * 192) * 4
      disk.data[i + 3] = 255
      pixels.push({ i, x: lon, y: lat, shade: 0.56 + (0.44 * z) / radius })
    }
  }
  const loops = Array.from({ length: 35 }, () => ({
    angle: random() * tau,
    length: 3 + random() ** 3 * 17,
    phase: random() * tau,
    speed: 0.13 + random() * 0.55,
    arc: 5 + random() * 17,
  }))
  const warmth = Math.max(0, Math.min(1, (temperature - 2700) / 800))
  return (c, t) => {
    const roll = floor(t * 4)
    for (const { i, x, y, shade } of pixels) {
      const a = (x + roll) % columns
      const v = round(map[a + y * columns] * shade * 20) / 20
      disk.data[i] = 170 + v * 136
      disk.data[i + 1] = Math.max(31, (v - 0.39) * 276 + warmth * 35)
      disk.data[i + 2] = Math.max(26, (v - 0.65) * 287 + warmth * 50)
    }
    c.putImageData(disk, 0, 0)
    c.globalCompositeOperation = 'destination-over'
    for (const { angle, length, phase, speed, arc } of loops) {
      const swell = 0.5 + 0.5 * sin(t * speed + phase)
      c.fillStyle = swell > 0.68 ? '#ffc678' : '#ff703f'
      for (let i = 0; i < 34; i++) {
        const u = i / 34
        const r = radius - 2 + length * (0.35 + swell * 0.65) * sin(u * PI)
        const phi = angle + cos(u * PI) * arc * 0.004 + 0.03 * sin(t * 0.08 + phase)
        c.globalAlpha = 0.85 * swell * (0.7 + 0.3 * sin(2 * t + i / 6 + phase))
        c.fillRect(round(96 + r * sin(phi)), round(96 + r * cos(phi)), 1, 1)
      }
    }
    bloom(c, 96, 96, 57, '#ffdc85', 1)
    bloom(c, 96, 96, 78, '#ff5721', 0.92)
    bloom(c, 96, 96, 94, '#f14d1a', 0.74 + 0.12 * sin(0.94 * t))
    c.globalCompositeOperation = 'lighter'
    bloom(c, 72, 78, 18, '#ffc078', 0.16 + 0.1 * sin(0.43 * t))
  }
}

export function Starlight({ star, model }: { star: string; model?: Model }) {
  const paint = useMemo(
    () => (model?.starK ? photosphere(model.starK, model.relief) : null),
    [model],
  )
  if (!model?.starWidth || !model.starK || !paint)
    return <span className="target-light" aria-hidden="true" />
  return (
    <figure
      className="star-study"
      style={
        { '--stellar-size': Math.min(1.12, 0.43 + model.starWidth * 0.31) } as React.CSSProperties
      }
    >
      <div className="star-disc">
        <Layer width={192} height={192} paint={paint} fps={12} />
      </div>
      <figcaption>
        {star} · {Math.round(model.starK)} K{' '}
        <small>Illustration · ≈{model.starWidth.toFixed(2)}° across</small>
      </figcaption>
    </figure>
  )
}
