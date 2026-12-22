import { useLayoutEffect, useMemo, useRef } from 'react'
import { stars } from '../data/catalogue'
import { origin, type Vec } from '../engine/clock'
import { direction, project, vector, type Point, type Star, type View } from '../engine/projection'

// Roll the celestial sphere into a field centred on RA 255°, Dec −42°.
// Hammer projection preserves area. Coordinates denote bearings, never distances.
export function allSky(star: Pick<Star, 'ra' | 'dec'>) {
  const [u, v, w] = vector(star.ra - 255, star.dec, 1)
  const tilt = (42 * Math.PI) / 180
  const local = direction([
    u * Math.cos(tilt) - w * Math.sin(tilt),
    v,
    w * Math.cos(tilt) + u * Math.sin(tilt),
  ])
  const half = ((((local.ra + 180) % 360) - 180) * Math.PI) / 360
  const lat = (local.dec * Math.PI) / 180
  const d = Math.sqrt(1 + Math.cos(lat) * Math.cos(half))
  return { x: 0.5 - (0.5 * Math.cos(lat) * Math.sin(half)) / d, y: 0.5 - (0.5 * Math.sin(lat)) / d }
}

function dots(c: CanvasRenderingContext2D, points: Point[]) {
  for (const { x, y, g, color, id } of points) {
    const px = Math.round(x),
      py = Math.round(y)
    const size = Math.max(0.12, Math.min(1, (9 - g) / 5.5))
    c.fillStyle =
      id === 'sun'
        ? '#fff4b0'
        : color === null
          ? '#fff'
          : color > 1.1
            ? '#ffb091'
            : color < 0.45
              ? '#b1ceff'
              : '#ffe9c6'
    c.globalAlpha = size
    c.fillRect(px, py, 1, 1)
    if (size > 0.79) {
      c.globalAlpha = 0.55 * size
      c.fillRect(px, py - 1, 1, 3)
      c.fillRect(px - 1, py, 3, 1)
      c.globalAlpha = 0.13 * size
      c.fillRect(px - 1, py - 1, 3, 3)
      if (g < 2.9) {
        c.fillRect(px - 3, py, 7, 1)
        c.fillRect(px, py - 3, 1, 7)
      }
    }
  }
  c.globalAlpha = 1
}
export function Bearings() {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const c = ref.current!.getContext('2d')!
    c.clearRect(0, 0, 480, 240)
    // Trace the celestial grid through the same projection as the selectable stars.
    function stroke(steps: number, at: (t: number) => { x: number; y: number }) {
      c.beginPath()
      let last: { x: number; y: number } | undefined
      for (let i = 0; i <= steps; i++) {
        const p = at(i / steps)
        if (!last || Math.abs(last.x - p.x) > 0.2) c.moveTo(p.x * 480, p.y * 240)
        else c.lineTo(p.x * 480, p.y * 240)
        last = p
      }
      c.stroke()
    }
    c.lineWidth = 0.5
    c.strokeStyle = '#b6d6df46'
    for (let ra = 0; ra < 360; ra += 30) stroke(100, (t) => allSky({ ra, dec: t * 180 - 90 }))
    for (let dec = -60; dec <= 60; dec += 30) stroke(240, (t) => allSky({ ra: t * 360, dec }))
    dots(
      c,
      stars.map((s) => {
        const { x, y } = allSky(s)
        return { x: x * 480, y: y * 240, id: s.id, pc: s.pc, g: s.g + 0.45, color: s.color }
      }),
    )
  }, [])
  return <canvas width="480" height="240" ref={ref} aria-hidden="true" />
}

export function StarField({ points, w, h }: { points: Point[]; w: number; h: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const c = ref.current!.getContext('2d')!
    c.clearRect(0, 0, w, h)
    dots(
      c,
      points.map((star) => ({ ...star, g: star.g - (w === 480 ? 1.25 : 0.15) })),
    )
  }, [points, w, h])
  return <canvas aria-hidden="true" ref={ref} width={w} height={h} />
}

const orbitView: View = { ra: 260, dec: -24, fov: 94, width: 640, height: 360 }
export function OrbitSky({
  at = origin,
  host,
  toward,
}: {
  at?: Vec
  host?: string
  toward?: Pick<Star, 'ra' | 'dec'>
}) {
  const points = useMemo(
    () =>
      project(
        stars,
        toward ? { ...orbitView, ra: toward.ra, dec: toward.dec } : orbitView,
        at,
        host,
      ),
    [at, host, toward],
  )
  return (
    <div className="orbit-sky">
      <StarField points={points} w={orbitView.width} h={orbitView.height} />
    </div>
  )
}
