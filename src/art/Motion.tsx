import { createContext, useContext, useEffectEvent, useLayoutEffect, useRef } from 'react'
import { Covered } from '../ui/Covered'

export const Still = createContext(false)
export type Paint = (context: CanvasRenderingContext2D, seconds: number) => void

// Drawn on a separate pixel grid. Animation time is local, in seconds. It can
// never move the campaign clock, change a reading or uncover future mail.
export function Layer({
  paint,
  width = 800,
  height = 450,
  fps = 18,
  className = '',
}: {
  paint: Paint
  width?: number
  height?: number
  fps?: number
  className?: string
}) {
  const still = useContext(Still)
  const covered = useContext(Covered)
  const canvas = useRef<HTMLCanvasElement>(null)
  const age = useRef(0)
  const draw = useEffectEvent((c: CanvasRenderingContext2D) => {
    c.clearRect(0, 0, width, height)
    c.save()
    paint(c, age.current)
    c.restore()
  })
  useLayoutEffect(() => {
    const c = canvas.current!.getContext('2d')!
    draw(c)
    if (still || covered) return
    let request = 0
    let last = performance.now()
    const frame = (now: number) => {
      if (now - last >= 1000 / fps - 1) {
        age.current += Math.min(0.2, (now - last) / 1000)
        last = now
        draw(c)
      }
      request = requestAnimationFrame(frame)
    }
    request = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(request)
  }, [width, height, fps, still, covered, paint])
  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      width={width}
      height={height}
      className={'pixel-layer ' + className}
    />
  )
}
