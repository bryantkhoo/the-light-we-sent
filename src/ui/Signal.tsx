import { useState } from 'react'
import { date, distance, position, voyage, waveRadius, type Signal } from '../engine/clock'
import { Lumen } from '../art/Lumen'
import { Help } from './Guide'
import type { Target } from '../engine/campaign'

export function SignalView({
  signal,
  target,
  forecast = false,
}: {
  signal: Signal
  target: Target
  forecast?: boolean
}) {
  const [step, seek] = useState(0)
  const { emission, reception } = signal
  const year = emission + ((reception - emission) * step) / 100
  const { path } = voyage(target.ly)
  const at = distance(position(path, year))
  const scale = 420 / target.ly
  const radius = waveRadius(signal, year)!
  const x = 226 + at * scale
  return (
    <section className="traceview">
      <header className="row spread">
        <span className="eyebrow">
          {forecast ? 'Forecast' : 'Signal replay'} ·{' '}
          {signal.id === 'report' ? 'To Earth' : 'From Earth'}
        </span>
        <Help topic="signal" />
      </header>
      <div className="diagram">
        <svg viewBox="0 0 900 340" aria-hidden="true">
          <defs>
            <radialGradient id="home">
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
          <circle cx="646" cy="170" r="5" fill="var(--gold)" />
          <circle cx="226" cy="170" r="44" fill="url(#home)" />
          <circle cx="226" cy="170" r="7" fill="#73e4fc" />
          <circle
            className="wave"
            cx={226 + scale * distance(signal.from)}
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
        <style>{`.diagram .little{left:${x / 9}%}`}</style>
        <span className="earth-label">Earth</span>
        <span className="probe-label" style={{ left: x / 9 + '%' }}>
          Lumen
        </span>
      </div>
      <div className="row spread readout">
        <b>
          {date(year)} · {step === 0 ? 'Emission' : step === 100 ? 'Contact' : 'In flight'}
        </b>
        <span>Radius {date(radius)} ly</span>
        <span>Lumen {date(at)} ly from Earth</span>
      </div>
      <input
        aria-label="Signal progress"
        type="range"
        min="0"
        max="100"
        value={step}
        onChange={(e) => seek(+e.target.value)}
      />
      <div className="row spread">
        <button onClick={() => seek(0)}>Sent {date(emission)}</button>
        <button onClick={() => seek(50)}>Halfway</button>
        <button onClick={() => seek(100)}>Contact {date(reception)}</button>
      </div>
      <small>
        Earth years · ly = light-years · {target.host} is {date(target.ly)} ly away
      </small>
    </section>
  )
}
