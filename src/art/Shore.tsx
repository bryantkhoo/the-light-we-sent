import { useEffect, useMemo, useRef, useState } from 'react'
import { stream as random } from '../engine/random'
import { Icon } from '../ui/Icon'
import type { Campaign } from '../engine/campaign'
type Rail = NonNullable<Campaign['reply']>['rail']

export function Harbour({ rail }: { rail: Rail }) {
  const wood = rail === 'timber'
  const posts = [351, 375, 405, 441, 484, 536, 604, 687]
  const y = (x: number) => Math.round(267 + (x - 351) * 0.062)
  const h = (x: number) => Math.round(14 + (x - 351) * 0.059)
  return (
    <figure className="harbour" aria-label={`Sunset at Amara’s pier with a ${rail} railing`}>
      <img src="/art/harbour.png" alt="Waves below the harbour at sunset" />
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

const rate = 22050
const seconds = 13
function synth(rail: Rail) {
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
export function Sound({ rail, muted }: { rail: Rail; muted: boolean }) {
  const audio = useRef<AudioContext | undefined>(undefined)
  const playing = useRef<AudioBufferSourceNode | undefined>(undefined)
  const { data, peaks } = useMemo(() => synth(rail), [rail])
  const [started, setStarted] = useState(0)
  const [time, setTime] = useState(0)
  const [played, setPlayed] = useState(false)
  useEffect(
    () => () => {
      playing.current?.stop()
      void audio.current?.close()
    },
    [],
  )
  useEffect(() => {
    if (!started) return
    const timer = window.setInterval(() => {
      const elapsed = (performance.now() - started) / 1000
      setTime(Math.min(seconds, elapsed))
      if (elapsed >= seconds) setStarted(0)
    }, 80)
    return () => clearInterval(timer)
  }, [started])
  useEffect(() => {
    if (muted) playing.current?.stop()
  }, [muted])
  function toggle() {
    playing.current?.stop()
    if (started) {
      setStarted(0)
      return
    }
    if (!muted && window.AudioContext) {
      const ctx = (audio.current ??= new AudioContext())
      void ctx.resume()
      const buffer = ctx.createBuffer(1, data.length, rate)
      buffer.copyToChannel(data, 0)
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.connect(ctx.destination)
      source.start()
      playing.current = source
    }
    setTime(0)
    setPlayed(true)
    setStarted(performance.now())
  }
  const audible = rail === 'iron'
  const description = `Wind brushes her coat. ${audible ? 'A sleeve taps the rail. Metal rings.' : 'No ring from the timber rail.'} Two waves break and draw back over the shingle.`
  return (
    <section className="recording" aria-label="Harbour recording">
      <div className="row">
        <button onClick={toggle} className="action">
          <Icon name={started ? 'pause' : 'play'} />
          {started ? 'Stop' : played ? 'Replay' : 'Play'} {muted ? 'captions' : 'waves'}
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
        {started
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
