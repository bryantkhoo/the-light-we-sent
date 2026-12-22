import { Still } from '../art/Motion'
import { Icon } from './Icon'
import { Covered } from './Covered'
import { useEffect, useState, useId, useContext, type CSSProperties } from 'react'
import { date, distance, position, voyage, waveRadius, type Signal } from '../engine/clock'
import { Lumen } from '../art/Lumen'
import { Help } from './Help'
import type { Target } from '../engine/campaign'

export function SignalView({
  signal,
  target,
  forecast = false,
  animate = false,
}: {
  signal: Signal
  target: Target
  forecast?: boolean
  animate?: boolean
}) {
  const home = useId()
  const [step, setStep] = useState(0)
  const covered = useContext(Covered)
  const still = useContext(Still)
  const [playing, setPlaying] = useState(animate && !still && !covered)
  useEffect(() => {
    if (covered || still) setPlaying(false)
  }, [covered, still])
  function seek(next: number) {
    setPlaying(false)
    setStep(next)
  }
  useEffect(() => {
    if (!playing) return
    const start = performance.now() - step * 55
    let frame = 0
    const tick = (now: number) => {
      const value = Math.max(0, Math.min(100, Math.round((now - start) / 55)))
      setStep(value)
      if (value === 100) setPlaying(false)
      else frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing])
  const { emission, reception } = signal
  const year = emission + ((reception - emission) * step) / 100
  const { path } = voyage(target.ly)
  const at = distance(position(path, year))
  const scale = 420 / target.ly
  const radius = waveRadius(signal, year)!
  const x = 226 + at * scale
  const centre = 226 + scale * distance(signal.from)
  const direction = signal.id === 'report' ? -1 : 1
  const front = centre + direction * scale * radius
  return (
    <section className="traceview">
      <header className="row spread">
        <span className="eyebrow">
          {forecast ? 'Forecast' : 'Signal replay'} ·{' '}
          {signal.id === 'report' ? 'To Earth' : 'From Earth'}
        </span>
        <Help topic="signal" />
      </header>
      <div className="diagram" style={{ '--probe-x': x / 9 + '%' } as CSSProperties}>
        <svg viewBox="0 0 900 340" aria-hidden="true">
          <defs>
            <radialGradient id={home}>
              <stop stopColor="#88ffff" stopOpacity=".4" />
              <stop offset="1" stopColor="#3db1ff" stopOpacity="0" />
            </radialGradient>
          </defs>
          <path
            d="M226 170H646"
            stroke="var(--mint)"
            strokeWidth="1"
            strokeDasharray={forecast ? '6 5' : '0'}
          />
          {Array.from({ length: Math.floor(target.ly) }, (_, i) => {
            const px = 226 + (i + 1) * scale
            return <path key={i} d={`M${px} 165v10`} stroke="var(--mint)" opacity=".77" />
          })}
          <circle cx="646" cy="170" r="5" fill="var(--gold)" />
          <circle cx="226" cy="170" r="44" fill={`url(#${home})`} />
          <circle cx="226" cy="170" r="10" fill="#62baf7" />
          <path d="M217 166h4v-3h6v4h-3v3h-5zM224 173h6v5h-5zM229 169h6v3h-6z" fill="#dcfff4" />
          <path d="M225 160a10 10 0 1 1 0 20c8-4 7-16 0-20" fill="#102a5e" opacity=".68" />
          <path d={`M${centre} 170H${front}`} stroke="var(--gold)" strokeWidth="2" />
          {step > 0 && step < 100 && (
            <circle className="wave" cx={front} cy={170} r="5" fill="#ffed9d" />
          )}
          <circle
            className="wave"
            cx={centre}
            cy="170"
            r={radius * scale}
            stroke="var(--gold)"
            strokeWidth="2"
            strokeDasharray={forecast ? '8 4' : '0'}
            fill="none"
          />
          {step === 100 ? (
            <circle
              cx={signal.id === 'report' ? 226 : x}
              cy="170"
              r="13"
              fill="#fff5be"
              stroke="var(--gold)"
              className="wave"
            />
          ) : null}
        </svg>
        <Lumen className="little" />
        <span className="earth-label">Earth</span>
        <span className="probe-label">Lumen</span>
      </div>
      <div className="row spread readout">
        <b>
          {date(year)} · {step === 0 ? 'Emission' : step === 100 ? 'Contact' : 'In flight'}
        </b>
        <span>Radius {date(radius)} ly</span>
        <span>Lumen {date(at)} ly from Earth</span>
      </div>
      <div className="playback">
        <button
          aria-label={playing ? 'Pause signal' : 'Play signal'}
          onClick={() => {
            if (step === 100) setStep(0)
            setPlaying(!playing)
          }}
        >
          <Icon name={playing ? 'pause' : 'play'} />
        </button>
        <input
          aria-label="Signal progress"
          aria-valuetext={`Year ${date(year)} · radius ${date(radius)} light-years`}
          type="range"
          min="0"
          max="100"
          value={step}
          onChange={(e) => seek(+e.target.value)}
        />
      </div>
      <div className="row spread">
        <button onClick={() => seek(0)}>Sent {date(emission)}</button>
        <button onClick={() => seek(50)}>Halfway</button>
        <button onClick={() => seek(100)}>Contact {date(reception)}</button>
      </div>
      <small>
        Earth years · 1 tick = 1 light-year · {target.host} is {date(target.ly)} ly away
      </small>
    </section>
  )
}
