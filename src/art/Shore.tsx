import { useEffect, useMemo, useContext, useState } from 'react'
import { synth, seconds, rate } from './waves'
import { playClip } from './score'
import { Covered } from '../ui/Covered'
import { Icon } from '../ui/Icon'
import { Highlights } from './Highlights'
import { usePicture } from './Picture'
import type { Campaign } from '../engine/campaign'
type Rail = NonNullable<Campaign['reply']>['rail']

export function Harbour({ rail, decorative }: { rail: Rail; decorative?: boolean }) {
  const { image, warning } = usePicture('harbour')
  if (warning) return decorative ? null : warning
  const wood = rail === 'timber'
  const posts = [351, 375, 405, 441, 484, 536, 604, 687]
  const y = (x: number) => Math.round(267 + (x - 351) * 0.062)
  const h = (x: number) => Math.round(14 + (x - 351) * 0.059)
  return (
    <figure className="harbour" aria-label={`Sunset at Amara’s pier with a ${rail} railing`}>
      <img {...image} />
      <Highlights scene="tide" />
      <svg viewBox="0 0 800 450" shapeRendering="crispEdges" aria-hidden="true">
        {posts.map((x, i) => {
          const w = wood ? 3 + Math.floor(i * 0.6) : i > 5 ? 4 : 2
          const right = posts[i + 1]
          return (
            <g key={x}>
              {right &&
                [0.97, 0.45].map((height, index) => (
                  <g key={index}>
                    <path
                      d={`M${x} ${y(x) - h(x) * height} L${right} ${y(right) - h(right) * height}`}
                      stroke={wood ? '#a75540' : '#413250'}
                      strokeWidth={wood ? w * 0.8 : w * 0.45}
                    />
                    <path
                      d={`M${x} ${y(x) - h(x) * height - w * 0.35} L${right} ${y(right) - h(right) * height - w * 0.35}`}
                      stroke={wood ? '#ffae65' : '#ed9a93'}
                      strokeWidth={wood ? 2 : 1}
                    />
                  </g>
                ))}
              <rect
                x={x}
                y={y(x) - h(x) - 3}
                width={w}
                height={h(x) + 6}
                fill={wood ? '#5c2f37' : '#242745'}
              />
              <rect
                x={x}
                y={y(x) - h(x) - 3}
                width={wood ? 2 : 1}
                height={h(x) + 4}
                fill={wood ? '#f28845' : '#ae6972'}
              />
              <rect
                x={x - 1}
                y={y(x) - h(x) - 3}
                width={w + 1}
                height={2}
                fill={wood ? '#ffcf74' : '#ffc282'}
              />
            </g>
          )
        })}
      </svg>
    </figure>
  )
}

export function Sound({
  rail,
  muted,
  description,
}: {
  rail: Rail
  muted: boolean
  description: string
}) {
  const covered = useContext(Covered)
  const { data, peaks } = useMemo(() => synth(rail), [rail])
  const [started, setStarted] = useState<number | null>(null)
  const [time, setTime] = useState(0)
  const [played, setPlayed] = useState(false)
  useEffect(() => {
    if (covered) setStarted(null)
  }, [covered])
  useEffect(() => {
    if (started === null) return
    const timer = window.setInterval(() => {
      const elapsed = (performance.now() - started) / 1000
      setTime(Math.min(seconds, elapsed))
      if (elapsed >= seconds) setStarted(null)
    }, 80)
    return () => clearInterval(timer)
  }, [started])
  useEffect(() => {
    if (started === null || muted || covered) return
    // Changing sound mid-caption resumes the same recording at its current position.
    return playClip(data, rate, (performance.now() - started) / 1000)
  }, [started, data, muted, covered])

  function toggle() {
    if (started !== null) {
      setStarted(null)
      return
    }
    setTime(0)
    setPlayed(true)
    setStarted(performance.now())
  }
  const audible = rail === 'iron'
  return (
    <section className="recording" aria-label="Harbour recording">
      <div className="row">
        <button onClick={toggle} className="action">
          <Icon name={started !== null ? 'pause' : 'play'} />
          {started !== null ? 'Stop' : played ? 'Replay' : 'Play'} {muted ? 'captions' : 'waves'}
        </button>
        <svg className="waveform" viewBox="0 0 624 80" aria-hidden="true">
          {peaks.map((v, i) => (
            <path
              key={i}
              d={`M${i * 4 + 1} ${40 - v * 115}v${v * 230}`}
              stroke={i / peaks.length < time / seconds ? 'var(--gold)' : 'var(--mint)'}
              strokeWidth="2"
            />
          ))}
        </svg>
        <small>0∶{Math.floor(time).toString().padStart(2, '0')} / 0∶13</small>
      </div>
      <p className="caption">
        {started !== null
          ? time < 1.2
            ? 'Wind brushes her coat.'
            : time < 2.8
              ? audible
                ? 'A sleeve taps the rail. Metal rings.'
                : 'No ring from the timber rail.'
              : time < 6.3
                ? 'A wave breaks on the shingle.'
                : 'Another wave breaks, then draws back.'
          : description}
      </p>
    </section>
  )
}
