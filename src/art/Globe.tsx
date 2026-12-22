import { useLayoutEffect, useMemo, useRef } from 'react'
import { materials, type Model } from '../engine/worlds'
import type { Trace } from '../engine/evidence'
import { geometry, raster } from './raster'
import { useSurface } from './surface'

function stipple(
  c: CanvasRenderingContext2D,
  size: number,
  m: Model,
  angle: number,
  values?: Trace,
) {
  c.clearRect(0, 0, size, size)
  const radius = 0.445 * size
  c.fillStyle = '#071619'
  c.beginPath()
  c.arc(size / 2, size / 2, radius, 0, 2 * Math.PI)
  c.fill()
  const tilt = m.tilt
  const step = (2 * Math.PI) / 162
  for (let j = -40; j <= 40; j++) {
    const lat = j * step
    const y = Math.sin(lat),
      r = Math.cos(lat)
    const n = Math.round(162 * r)
    for (let i = 0; i < n; i++) {
      const lon = (i / n + angle / 360) * 2 * Math.PI,
        z = Math.cos(lon) * r
      if (z < 0) continue
      const x = Math.sin(lon) * r
      const px = x * Math.cos(tilt) - y * Math.sin(tilt),
        py = y * Math.cos(tilt) + x * Math.sin(tilt)
      const major = Math.min(((i / n) * 12) % 1, 1 - (((i / n) * 12) % 1)) < 0.04 || j % 16 === 0
      const X = Math.round(size / 2 + px * radius),
        Y = Math.round(size / 2 + py * radius)
      const band = values?.[j < -12 ? 0 : j > 12 ? 2 : 1]
      c.globalAlpha = major ? 0.9 : Math.max(0.18, 0.55 - 0.26 * px - 0.24 * py)
      c.fillStyle = major ? '#c1ffe3' : '#7acebd'
      if (values && band === null) {
        if ((i + j) % 4 !== 0) continue
        c.fillStyle = '#7a8895'
      }
      c.fillRect(X, Y, 1, 1)
    }
  }
  c.globalAlpha = 1
  c.lineWidth = 1
  c.strokeStyle = '#87dbbc'
  c.beginPath()
  c.arc(size / 2, size / 2, radius, 0, Math.PI * 2)
  c.stroke()
}

export function Globe({
  model,
  year,
  angle = 0,
  rotate,
  wire = false,
  size = 256,
  values,
}: {
  model: Model
  year: number
  angle?: number
  rotate?: (v: number) => void
  wire?: boolean
  size?: number
  values?: Trace
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const drag = useRef<{ x: number; angle: number } | undefined>(undefined)
  const texture = useSurface(model, wire)
  const geo = useMemo(() => (wire ? null : geometry(model, size)), [model, size, wire])
  const pixels = useMemo(() => new ImageData(size, size), [size])
  useLayoutEffect(() => {
    const c = ref.current!.getContext('2d')!
    if (geo && texture) {
      raster(model, texture, geo, year, angle, pixels.data)
      c.putImageData(pixels, 0, 0)
    } else stipple(c, size, model, angle, values)
  }, [texture, model, geo, angle, pixels, year, size, values])
  return (
    <canvas
      ref={ref}
      data-ready={wire || !!texture}
      width={size}
      height={size}
      className={'globe ' + (rotate ? 'turnable' : '')}
      onPointerDown={(e) => {
        if (!rotate) return
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = { x: e.clientX, angle }
      }}
      onLostPointerCapture={() => {
        drag.current = undefined
      }}
      onPointerMove={(e) => {
        if (rotate && drag.current && e.currentTarget.hasPointerCapture(e.pointerId))
          rotate(
            ((Math.round(
              drag.current.angle -
                ((e.clientX - drag.current.x) * 240) / e.currentTarget.clientWidth,
            ) %
              360) +
              360) %
              360,
          )
      }}
      aria-label={
        wire
          ? 'Stippled evidence model. Bands are schematic.'
          : 'Reconstruction · ' + materials[model.family][0]
      }
      role="img"
    />
  )
}
