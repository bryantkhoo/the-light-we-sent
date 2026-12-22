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
      // Same camera as the rasterizer. Facing east moves the meridians west.
      const lon = (i / n - angle / 360) * 2 * Math.PI,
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
  // Reference ticks are outside the limb, with a longer mark every 30°.
  c.beginPath()
  c.lineWidth = size / 256
  c.strokeStyle = '#82d6c8'
  for (let i = 0; i < 72; i++) {
    const a = (i * Math.PI) / 36
    const point = (r: number) =>
      [size / 2 + Math.cos(a) * r * size, size / 2 + Math.sin(a) * r * size] as const
    c.moveTo(...point(0.466))
    c.lineTo(...point(i % 6 === 0 ? 0.497 : 0.477))
  }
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
  const old = useRef<HTMLCanvasElement>(null)
  const prior = useRef<{ wire: boolean; angle: number; model: Model } | undefined>(undefined)
  const drag = useRef<{ x: number; angle: number } | undefined>(undefined)
  const texture = useSurface(model, wire)
  const geo = useMemo(() => (wire ? null : geometry(model, size)), [model, size, wire])
  const pixels = useMemo(() => new ImageData(size, size), [size])
  useLayoutEffect(() => {
    const c = ref.current!.getContext('2d')!
    const previous = prior.current
    const overlay = old.current
    // Crossfade an actual, co-registered frame only when switching Atlas layers.
    // A drag during the transition immediately takes control of the globe.
    if (overlay && previous) {
      if (previous.angle !== angle || previous.model !== model || previous.wire !== wire)
        overlay.getAnimations().forEach((a) => a.cancel())
      if (
        previous.model === model &&
        previous.angle === angle &&
        previous.wire !== wire &&
        !overlay.closest('.still')
      ) {
        const frame = overlay.getContext('2d')!
        frame.clearRect(0, 0, size, size)
        frame.drawImage(ref.current!, 0, 0)
        overlay.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, easing: 'ease-out' })
      }
    }
    prior.current = { wire, angle, model }
    if (geo && texture) {
      raster(model, texture, geo, year, angle, pixels.data)
      c.putImageData(pixels, 0, 0)
    } else if (wire) stipple(c, size, model, angle, values)
    else {
      // Do not pass a placeholder wireframe off as an illustrated surface.
      c.clearRect(0, 0, size, size)
      c.beginPath()
      c.arc(size / 2, size / 2, size * 0.445, 0, Math.PI * 2)
      c.fillStyle = '#121626'
      c.fill()
      c.strokeStyle = '#e09e65'
      c.setLineDash([2, 5])
      c.stroke()
    }
  }, [texture, model, geo, angle, pixels, year, size, values])
  const face = (
    <canvas
      ref={ref}
      data-ready={wire || !!texture}
      aria-busy={!wire && !texture}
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
  if (!rotate) return face
  return (
    <div className="rotating">
      {face}
      <canvas className="last-layer" ref={old} width={size} height={size} aria-hidden="true" />
    </div>
  )
}
