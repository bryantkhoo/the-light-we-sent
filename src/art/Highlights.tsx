import { Layer, type Paint } from './Motion'
import { stream } from '../engine/random'

const { cos, sin, floor, round, PI } = Math
const rng = stream(316)
const ripples = Array.from({ length: 190 }, () => ({
  depth: rng(),
  spread: rng() + rng() - 1,
  phase: rng() * 2 * PI,
  span: rng(),
  drift: rng(),
}))
const glints = Array.from({ length: 68 }, () => ({
  x: rng(),
  y: rng(),
  phase: rng() * 6,
  size: rng(),
}))

export function bloom(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  colour: string,
  amount: number,
) {
  const glow = c.createRadialGradient(x, y, 0, x, y, radius)
  glow.addColorStop(0, colour + 'ff')
  glow.addColorStop(0.23, colour + '62')
  glow.addColorStop(1, colour + '00')
  c.fillStyle = glow
  c.globalAlpha = amount
  c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
}

function sun(c: CanvasRenderingContext2D, t: number, x: number, y: number, strength: number) {
  c.globalCompositeOperation = 'lighter'
  const peak = 0.5 + 0.5 * sin(0.7 * t)
  bloom(c, x, y, 123, '#fa6931', strength * (0.3 + 0.09 * peak))
  bloom(c, x, y, 32, '#ffa134', strength * (0.41 + 0.21 * peak))
  c.fillStyle = '#ffe7b2'
  for (let i = 1; i < 100; i++) {
    c.globalAlpha = strength * ((100 - i) / 100) ** 3 * (0.45 + 0.3 * peak)
    c.fillRect(x - i, y, 1, 1)
    c.fillRect(x + i, y, 1, 1)
    if (i < 12) c.fillRect(x, y - i, 1, 1)
  }
}

function stars(c: CanvasRenderingContext2D, t: number, limit: number) {
  c.fillStyle = '#ffe5be'
  for (const glint of glints) {
    const y = floor(glint.y * 305)
    if (y > limit - glint.x * 90) continue
    const opacity = 0.5 + 0.5 * cos(t * (0.34 + glint.size * 0.23) + glint.phase)
    c.globalAlpha = 0.13 + opacity ** 3 * 0.55
    const x = floor(glint.x * 800)
    c.fillRect(x, y, 1, 1)
    if (glint.size > 0.9) {
      c.globalAlpha = opacity ** 8 * 0.39
      c.fillRect(x - 1, y, 3, 1)
      c.fillRect(x, y - 1, 1, 3)
    }
  }
}

const dawn: Paint = (c, t) => {
  stars(c, t, 360)
  sun(c, t, 400, 336, 0.9)
  // Short shafts clear the limb one pixel at a time.
  for (let i = -6; i <= 6; i++) {
    c.globalAlpha = 0.4
    c.fillStyle = '#ff935c'
    const h = round((1 - Math.abs(i / 7)) * (3 + 1.5 * cos(t * 0.64 + i * 0.3)))
    c.fillRect(400 + i, 336 - h, 1, h)
  }
}
const earth: Paint = (c, t) => {
  stars(c, t, 217)
  sun(c, t, 735, 151, 0.7)
  for (const { depth, spread, phase, span } of ripples) {
    const y = depth * 120
    const x = 718 - y * 0.32 + spread * (14 + y * 0.34)
    c.globalAlpha = (0.5 + 0.5 * sin(t * 1.3 + phase)) ** 4 * 0.75
    c.fillStyle = '#ffb353'
    c.fillRect(round(x), round(161 + y), 1 + round(span * (1 + depth * 4)), 1)
  }
}
const venus: Paint = (c, t) => {
  stars(c, t, 181)
  sun(c, t, 707, 134, 0.59)
}

// Project each crest toward the viewer as it travels away from the horizon.
// Occlude it at the pier, along the rocks and behind the headland on the right.
const tide: Paint = (c, t) => {
  c.globalCompositeOperation = 'lighter'
  for (const { depth, spread, phase, span, drift } of ripples) {
    const z = (depth + t * (0.025 + 0.009 * drift)) % 1
    const y = 227 + floor(183 * z * z)
    const x = round(169 + spread * (51 + z * 156) + z * 6 * cos(phase + t * 0.85))
    if (y > 382 || x < 4 || x > 340 || (x < 115 && y > 359) || (x > 273 && y > 350)) continue
    const shine = (0.5 + 0.5 * cos(t * (1 + span) + phase)) ** 2
    c.globalAlpha = (0.1 + 0.82 * shine) * (1 - z ** 5) * (1 - Math.abs(spread) * 0.5)
    c.fillStyle = Math.abs(spread) < 0.31 ? '#ffaf71' : '#5489b2'
    c.fillRect(x, y, round(1 + span * 13 * z * shine), span > 0.73 && z > 0.64 ? 2 : 1)
  }
  bloom(c, 169, 204, 79, '#ffa043', 0.1 + 0.05 * sin(0.55 * t))
  c.globalCompositeOperation = 'source-over'
  c.fillStyle = '#3e283e'
  // Three gulls, just as in both of Amara's drawings.
  for (let n = 0; n < 3; n++) {
    const x = round(((t * 15 + 630 + n * 22) % 960) - 80)
    const y = round(139 + 14 * sin(t * 0.36 + n * 0.9) + n * 9)
    const flap = sin(t * 5.3 + n)
    c.globalAlpha = 0.8
    for (let dx = -4; dx <= 4; dx++) {
      const dy = Math.sin(Math.abs(dx) * 0.55) * 1.5 + flap * Math.abs(dx) * 0.72
      c.fillRect(x + dx, round(y - dy), 1, Math.abs(dx) < 2 ? 2 : 1)
    }
  }
}
const scenes = { dawn, earth, venus, tide }
export function Highlights({ scene }: { scene: keyof typeof scenes }) {
  return (
    <Layer
      paint={scenes[scene]}
      className={'highlights ' + scene}
      fps={scene === 'tide' ? 24 : 12}
    />
  )
}
