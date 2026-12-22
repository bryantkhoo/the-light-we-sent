import { Layer, type Paint } from './Motion'
import { useLayoutEffect, useRef } from 'react'

// One hand-built sprite. Rasterise at the same pitch as the world, never as text.
function paint(c: CanvasRenderingContext2D) {
  function rect(x: number, y: number, w: number, h: number, ink: string) {
    c.fillStyle = ink
    c.fillRect(x, y, w, h)
  }
  function line(x: number, y: number, X: number, Y: number, ink: string) {
    const steps = Math.max(Math.abs(X - x), Math.abs(Y - y), 1)
    for (let i = 0; i <= steps; i++)
      rect(Math.round(x + ((X - x) * i) / steps), Math.round(y + ((Y - y) * i) / steps), 1, 1, ink)
  }
  const ivory = '#fff9dc',
    bright = '#ffdc86',
    bronze = '#b7662f',
    dark = '#452b37',
    yellow = '#ffa743'
  // Mount, radio mast and shadowed thrusters.
  line(46, 21, 54, 2, bronze)
  line(47, 19, 54, 2, bright)
  rect(53, 2, 2, 2, yellow)
  rect(54, 1, 1, 2, ivory)
  rect(27, 23, 11, 9, dark)
  rect(29, 23, 6, 7, '#787088')
  rect(23, 25, 10, 3, bright)
  rect(23, 27, 10, 1, bronze)
  rect(34, 31, 17, 4, dark)
  rect(37, 33, 3, 2, '#72728c')
  rect(41, 33, 9, 1, '#bd8873')
  rect(45, 19, 4, 2, bright)
  // Multi-layer foil with stepped specular facets.
  const foil = [
    '1222344333444344444432',
    '1223233343332222233211',
    '1222122221111111122221',
    '1121131211233332121121',
    '0112112112232333222110',
    '0111122213222233112100',
    '0111222211223232111100',
    '0121112110111221221000',
    '0112121100011112111100',
    '0012112201111122111100',
    '0011111112111221112200',
    '0111102111222221211100',
    '0011112311212111111100',
    '0011101211111101101000',
    '0001001111111100000000',
  ]
  foil.forEach((s, y) =>
    s
      .split('')
      .forEach((f, x) => rect(33 + x, y + 20, 1, 1, [dark, bronze, yellow, bright, ivory][+f])),
  )
  rect(36, 24, 3, 5, '#5e3232')
  rect(36, 25, 2, 2, ivory)
  rect(38, 31, 2, 1, yellow)
  for (let x = -6; x <= 6; x++)
    for (let y = -7; y <= 7; y++) {
      const r = Math.hypot(x * 1.17, y)
      if (r < 7.3)
        rect(
          x + 54,
          y + 27,
          1,
          1,
          r > 6.3
            ? y < 0
              ? ivory
              : bronze
            : r > 5.6
              ? yellow
              : r > 5
                ? '#663b43'
                : r > 4.4
                  ? '#32304a'
                  : '#100f22',
        )
    }
  rect(55, 24, 2, 2, '#83c9ed')
  rect(56, 24, 1, 1, ivory)
  rect(53, 25, 1, 1, '#6b78aa')
  rect(51, 29, 2, 1, '#473461')
  rect(49, 26, 1, 3, bright)
  for (const side of [-1, 1]) {
    for (let y = 0; y <= 13; y++)
      for (let x = 0; x <= 26; x++) {
        const edge = x === 0 || y === 0 || x === 26 || y === 13
        const grid = x % 5 === 1 || y % 6 === 1
        const color = edge
          ? y === 13 || x === 26
            ? bright
            : bronze
          : grid
            ? x % 5 === 1
              ? '#636598'
              : '#495185'
            : (x + y) % 9 <= 1
              ? '#27396e'
              : x > 11
                ? '#192554'
                : '#11214d'
        rect(
          5 + x - Math.floor(y * 0.27),
          27 + side * (4 + y + Math.round((26 - x) * 0.1)),
          1,
          1,
          color,
        )
      }
    line(24, 27 + side * 4, 26, 27, bronze)
    rect(29, 27 + side * 4, 2, 1, ivory)
  }
}
const glint: Paint = (c, seconds) => {
  // Light moves cell by cell over each panel. Keep the outline sharp at all scales.
  const step = (seconds % 10) * 9 - 18
  for (let y = 1; y < 13; y++) {
    for (let x = 1; x < 26; x++) {
      const shine = Math.max(0, 1 - Math.abs(x + y * 0.35 - step) / 6)
      if (!shine) continue
      c.globalAlpha = shine * shine * 0.57
      c.fillStyle = x % 5 === 1 || y % 6 === 1 ? '#ffe7ba' : '#6da2ea'
      for (const side of [-1, 1])
        c.fillRect(
          5 + x - Math.floor(y * 0.27),
          27 + side * (4 + y + Math.round((26 - x) * 0.1)),
          1,
          1,
        )
    }
  }
  c.fillStyle = '#ffefa9'
  c.globalAlpha = 0.34 + 0.31 * Math.cos(seconds * 1.8)
  c.fillRect(37, 20, 8, 1)
  c.fillRect(49, 21, 1, 3)
  // The three-pixel shutter closes and opens twice per scan.
  const iris = Math.round(3 * Math.max(0, 1 - Math.abs((seconds % 7) - 4.3) * 3))
  c.fillStyle = '#47516e'
  c.globalAlpha = 0.85
  c.fillRect(51, 24, 7, iris)
  c.fillRect(51, 31 - iris, 7, iris)
}

export function Lumen({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    paint(ref.current!.getContext('2d')!)
  }, [])
  return (
    <span
      className={'probe ' + className}
      role="img"
      aria-label="Lumen, a gold probe with two blue solar panels"
    >
      <canvas ref={ref} width={64} height={50} />
      <Layer paint={glint} width={64} height={50} fps={15} />
      <i />
    </span>
  )
}
