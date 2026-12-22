import { useEffect, useRef } from 'react'

export const random = (seed: number) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}

export function Sky({ quiet = false }: { quiet?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const draw = () => {
      const w = (canvas.width = Math.ceil(canvas.clientWidth / 2)),
        h = (canvas.height = Math.ceil(canvas.clientHeight / 2))
      const c = canvas.getContext('2d')!
      const rnd = random(12)
      for (let i = 0; i < (w * h) / (quiet ? 1800 : 300); i++) {
        const x = Math.floor(rnd() * w),
          y = Math.floor(rnd() * h)
        const size = rnd()
        c.fillStyle = ['#f7f7ff', '#89ccff', '#ff946d', '#fff6c4', '#d4d1ff'][Math.floor(rnd() * 5)]
        c.globalAlpha = 0.1 + 0.82 * size ** 4
        c.fillRect(x, y, 1, 1)
        if (size > 0.982) {
          c.globalAlpha = 0.28
          c.fillRect(x - 1, y, 3, 1)
          c.fillRect(x, y - 1, 1, 3)
          c.globalAlpha = 0.09
          c.fillRect(x - 1, y - 1, 3, 3)
        }
      }
    }
    const ro = new ResizeObserver(draw)
    ro.observe(canvas)
    return () => ro.disconnect()
  }, [quiet])
  return <canvas ref={ref} className="sky" aria-hidden="true" />
}
