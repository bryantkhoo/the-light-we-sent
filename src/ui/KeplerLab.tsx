import { useState } from 'react'
import { photometry, kepler, dips, alignKepler, fitsKepler, median } from '../engine/kepler'
import { phase } from '../engine/evidence'
import type { Play } from '../session'
import { Shelve } from './Survey'
import { Help } from './Guide'
import { Icon } from './Icon'

type Row = (typeof photometry)[number]
const short = (n: number | null) => (n === null ? '—' : n.toFixed(5))
const cycle = (t: number, period: number) => (phase(t, period, dips[0].t) + 0.5) % 1
const start = photometry[0].t,
  range = photometry.at(-1)!.t - start
function Graph({
  row,
  period,
  pick,
}: {
  row: Row
  period?: number
  pick?: (index: number) => void
}) {
  const x = (s: Row) => 5 + 990 * (period ? cycle(s.t, period) : (s.t - start) / range)
  const y = (s: Row) => (s.flux === null ? 55 : 18 + (1 - s.flux) * 5700)
  const path = photometry
    .map((s, i) => (s.valid ? (i && photometry[i - 1].valid ? 'L' : 'M') + x(s) + ' ' + y(s) : ''))
    .join('')
  return (
    <div className="observed-plot">
      <span className="normal">1.00</span>
      <span className="low">0.99</span>
      <svg
        viewBox="0 0 1000 110"
        preserveAspectRatio="none"
        aria-hidden="true"
        onClick={
          pick
            ? (e) => {
                const bounds = e.currentTarget.getBoundingClientRect()
                const px = ((e.clientX - bounds.left) / bounds.width) * 1000
                pick(
                  photometry.reduce((a, s) => (Math.abs(x(s) - px) < Math.abs(x(a) - px) ? s : a))
                    .i,
                )
              }
            : undefined
        }
      >
        <path d="M0 18H1000M0 75H1000" stroke="var(--grid)" strokeDasharray="4 6" />
        {period && <path d="M500 0V110" stroke="var(--mint)" strokeDasharray="3 4" />}
        {photometry
          .filter((s) => !s.valid)
          .map((s) => (
            <path key={s.i} d={`M${x(s)} 0v110`} stroke="#628485" opacity=".35" strokeWidth="2" />
          ))}
        {!period && (
          <path
            d={path}
            fill="none"
            stroke="var(--gold)"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
        )}
        {photometry
          .filter((s) => s.valid)
          .map((s) => (
            <circle
              key={s.i}
              cx={x(s)}
              cy={y(s)}
              r={period ? 2.3 : 1.4}
              fill={s.flux! < 0.995 ? 'var(--gold)' : 'var(--mint)'}
            />
          ))}
        <path d={`M${x(row)} 0v110`} stroke="var(--paper)" strokeWidth="1" strokeDasharray="2 4" />
        <rect
          x={x(row) - 5}
          y={y(row) - 5}
          width={10}
          height={10}
          fill="none"
          stroke="var(--paper)"
        />
      </svg>
    </div>
  )
}

export function KeplerTable({ period, pick }: { period: number; pick?: (index: number) => void }) {
  const [page, setPage] = useState(0)
  const pages = Math.ceil(photometry.length / 20)
  return (
    <details>
      <summary>476 samples · Methods and sources</summary>
      <p>
        {kepler.product} · {kepler.cadence} · Data release {kepler.release}
      </p>
      <p>
        Days after BJD {kepler.bjd}, in {kepler.time} time. Flux and error divided by the same
        median, {median.toFixed(1)} electrons per second. Nonzero quality flags exclude 43 readings.
        They remain as gaps.
      </p>
      <p>
        The four dip centres are estimates from readings below 0.995. Each time is weighted by lost
        light. A trial cycle fits when consecutive centres line up within 0.032 cycles of the first.
        These checks apply to this short segment only.
      </p>
      <a target="_blank" rel="noreferrer" href={kepler.url}>
        Kepler · MAST/STScI · Original FITS file ↗
      </a>
      <div className="row">
        <button disabled={!page} onClick={() => setPage(page - 1)}>
          Previous
        </button>
        <span>
          Page {page + 1} of {pages}
        </span>
        <button disabled={page === pages - 1} onClick={() => setPage(page + 1)}>
          Next
        </button>
      </div>
      <table>
        <thead>
          <tr>
            <th>Day</th>
            <th>Flux</th>
            <th>Error</th>
            <th>Phase</th>
            <th>Flag</th>
          </tr>
        </thead>
        <tbody>
          {photometry.slice(page * 20, (page + 1) * 20).map((s) => (
            <tr key={s.i}>
              <td>{pick ? <button onClick={() => pick(s.i)}>{short(s.t)}</button> : short(s.t)}</td>
              <td>{short(s.flux)}</td>
              <td>{short(s.error)}</td>
              <td>{short(phase(s.t, period, dips[0].t))}</td>
              <td>{s.q || 'Valid'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  )
}

export function KeplerLab({ run, act }: Play) {
  const { period, index } = run.keplerDial
  function pick(index: number) {
    act({ type: 'tune', dial: { index } })
  }
  const row = photometry[index]
  const good = fitsKepler(period)
  return (
    <article className="instrument kepler">
      <header className="row spread">
        <div>
          <div className="eyebrow">NASA Kepler · {kepler.name} · 2–11 May 2009 · Q0</div>
          <h2>Try a real star</h2>
        </div>
        <Help topic="period" />
      </header>
      <div className="row spread measure">
        <span>Observed brightness · days after BJD 2454833</span>
        <span>Grey stripes · gaps</span>
      </div>
      <Graph row={row} pick={pick} />
      <div className="row sample-control">
        <button aria-label="Previous reading" disabled={!index} onClick={() => pick(index - 1)}>
          ‹
        </button>
        <span>
          Day {short(row.t)} ·{' '}
          {row.valid
            ? 'Flux ' + short(row.flux) + ' ± ' + short(row.error)
            : 'Missing · quality flag ' + row.q}
        </span>
        <button
          aria-label="Next reading"
          disabled={index === photometry.length - 1}
          onClick={() => pick(index + 1)}
        >
          ›
        </button>
      </div>
      <div className="row spread measure">
        <span>Folded brightness · one cycle</span>
        <span>Centre the four dips</span>
      </div>
      <Graph row={row} period={period} />
      <div className="row dial">
        <label htmlFor="observed">
          Period <b>{period.toFixed(2)} d</b>
        </label>
        <input
          id="observed"
          type="range"
          min="1"
          max="5"
          step=".01"
          value={period}
          onChange={(e) => act({ type: 'tune', dial: { period: +e.target.value } })}
        />
        <button onClick={() => act({ type: 'tune', dial: { period: alignKepler() } })}>
          Align dips
        </button>
      </div>
      {good ? (
        <div className="feedback">
          <p>Four dips line up. Other causes, including two eclipsing stars, could also fit.</p>
          <div className="row">
            <button className="action" onClick={() => act({ type: 'kepler', candidate: true })}>
              Record a possible transit <Icon name="next" />
            </button>
            <button onClick={() => act({ type: 'kepler', candidate: false })}>
              Keep looking for more cycles
            </button>
          </div>
        </div>
      ) : (
        <p className="dim">
          Use the dial or align the dips. This record belongs to {kepler.name}, a calibration star
          separate from {run.target.name}.
        </p>
      )}
      <div className="row spread table-row">
        <KeplerTable period={period} pick={pick} />
        <Shelve act={act} />
      </div>
    </article>
  )
}
