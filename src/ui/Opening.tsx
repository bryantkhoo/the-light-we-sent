import { useState } from 'react'
import type { Play } from '../session'
import { Lumen } from '../art/Lumen'
import { Icon } from './Icon'
import { Help } from './Guide'

const spots = [
  ['Thin blue edge', 51, 52],
  ['Clouds', 68, 61],
  ['Ocean', 59, 71],
] as const
const earth = [2, 1, 3],
  venus = [2, 4, 3]

function Limb({ run, act }: Play) {
  const [wrong, setWrong] = useState(false)
  const [list, setList] = useState(false)
  const spot = run.reference.spot
  function focus(i: number) {
    act({ type: 'focus', spot: i })
    setWrong(false)
  }
  function mark() {
    if (spot !== 0) setWrong(true)
    else act({ type: 'look' })
  }
  return (
    <>
      <div className="look-frame">
        {spots.map(([name, x, y], i) => (
          <button
            key={i}
            aria-label={name}
            aria-pressed={spot === i}
            data-first={i === spot ? '' : undefined}
            onKeyDown={(e) => {
              const sign =
                e.key === 'ArrowLeft' || e.key === 'ArrowUp'
                  ? -1
                  : e.key === 'ArrowRight' || e.key === 'ArrowDown'
                    ? 1
                    : 0
              if (!sign) return
              e.preventDefault()
              const index = (i + spots.length + sign) % spots.length
              focus(index)
              e.currentTarget.parentElement!.querySelectorAll('button')[index].focus()
            }}
            onClick={() => focus(i)}
            className="reticle"
            style={{ left: x + '%', top: y + '%' }}
          >
            <i />
          </button>
        ))}
      </div>
      <div className="script stack">
        <h2>Select the thin blue edge.</h2>
        <Help topic="earth" />
      </div>
      <div className="scene-foot">
        <div className="stack">
          {list && (
            <div className="row">
              {spots.map(([name], i) => (
                <button key={name} aria-pressed={spot === i} onClick={() => focus(i)}>
                  {name}
                </button>
              ))}
            </div>
          )}
          <div aria-live="polite">
            {wrong ? 'Follow the glow above the clouds.' : 'Focus · ' + spots[spot][0]}
          </div>
          <div className="row">
            <button data-observe className="action" onClick={mark}>
              Observe Earth <kbd>E</kbd>
            </button>
            <button onClick={() => setList(!list)} aria-expanded={list}>
              {list ? 'Hide features' : 'List features'}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}

function ReferencePlot({ run, act }: Play) {
  const [issue, setIssue] = useState(false)
  const { hidden, toggled } = run.reference
  function select(band: number) {
    setIssue(toggled && !hidden && band !== 1)
    act({ type: 'reference', band })
  }
  const hint = !toggled
    ? 'Hide a reference line to see the one underneath.'
    : hidden
      ? `Show ${hidden === 'earth' ? 'Earth' : 'Venus'} again to compare both lines.`
      : issue
        ? 'Same depth here. Look for a deeper dip.'
        : 'Select the band where the lines differ.'
  return (
    <section className="reference instrument">
      <header className="row spread">
        <div>
          <div className="eyebrow">Atmospheric references · Practice data</div>
          <h2>Compare the two lines.</h2>
        </div>
        <Help topic="venus" />
      </header>
      <div className="row">
        {(['earth', 'venus'] as const).map((w) => (
          <button
            key={w}
            data-first={w === 'earth' ? '' : undefined}
            className={'key ' + (w === 'earth' ? 'dotted' : 'solid')}
            aria-pressed={hidden !== w}
            onClick={() => {
              setIssue(false)
              act({ type: 'toggle', world: w })
            }}
          >
            {w === 'earth' ? 'Earth' : 'Venus'}
          </button>
        ))}
        <span className="dim">Depth / noise · unitless</span>
      </div>
      <div className="segments">
        {['A', 'B', 'C'].map((b, i) => (
          <button
            key={b}
            aria-label={`Band ${b}, Earth ${earth[i]}, Venus ${venus[i]}`}
            onClick={() => select(i)}
          >
            <svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true">
              {[venus, earth].map(
                (vals, k) =>
                  hidden !== ['venus', 'earth'][k] && (
                    <path
                      key={k}
                      d={`M0 12H110L134 ${12 + vals[i] * 18}H166L190 12H300`}
                      stroke={k ? 'var(--mint)' : 'var(--gold)'}
                      fill="none"
                      strokeWidth={k ? 2 : 3}
                      strokeDasharray={k ? '6 4' : 'none'}
                      vectorEffect="non-scaling-stroke"
                    />
                  ),
              )}
            </svg>
            <span>
              {b} · {hidden === 'earth' ? '–' : earth[i]} / {hidden === 'venus' ? '–' : venus[i]}
            </span>
          </button>
        ))}
      </div>
      <p aria-live="polite">{hint}</p>
      <div className="row spread">
        <details>
          <summary>Sample table</summary>
          <table>
            <caption>Simulated reference depth · unitless</caption>
            <thead>
              <tr>
                <th>Band</th>
                <th>Earth</th>
                <th>Venus</th>
                <th>Quality</th>
              </tr>
            </thead>
            <tbody>
              {earth.map((d, i) => (
                <tr key={i}>
                  <th>{'ABC'[i]}</th>
                  <td>{d}</td>
                  <td>{venus[i]}</td>
                  <td>Valid</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
        <button onClick={() => act({ type: 'back' })}>
          <Icon name="back" />
          Back to orbit
        </button>
      </div>
    </section>
  )
}

export function Opening({ run, act }: Play) {
  const { stage } = run
  const blue = stage === 'wake' || stage === 'home' || stage === 'earth'
  const lines = stage === 'calibrate'
  if (stage === 'map')
    return (
      <article className="stack">
        <div className="eyebrow">Star map · Training route</div>
        <h2>Meridian b</h2>
        <p>12 light-years · 60 Earth years to arrive at one fifth of light speed.</p>
        <button className="action" onClick={() => act({ type: 'launch' })}>
          Launch · 2260
        </button>
      </article>
    )
  return (
    <article className={'opening ' + (lines ? 'comparing' : '')}>
      <div className="tableau" aria-hidden="true">
        <div className="look-frame">
          <img className="limb" src={'/art/' + (blue ? 'earth' : 'venus') + '.png'} alt="" />
          {lines && (
            <svg className="contours" viewBox="0 0 1672 941">
              {Array.from({ length: 55 }, (_, i) => (
                <path
                  key={i}
                  d={`M0 ${801 + i * 16} Q828 ${327 + i * 8} 1672 ${270 + i * 15}`}
                  fill="none"
                  stroke="var(--mint)"
                  strokeWidth={i === 0 ? 2 : 1}
                  strokeDasharray={i % 5 ? '2 9' : '3 4'}
                />
              ))}
            </svg>
          )}
        </div>
        {!lines && <Lumen className="float voyager" />}
      </div>
      {stage === 'wake' && (
        <>
          <section className="script stack">
            <div className="eyebrow">Earth · Mission Control</div>
            <h2>Lumen, tell me the first thing you see.</h2>
          </section>
          <div className="scene-foot">
            <button data-first className="action" onClick={() => act({ type: 'moveOn' })}>
              Look closer <Icon name="next" />
            </button>
          </div>
        </>
      )}
      {stage === 'home' && <Limb run={run} act={act} />}
      {stage === 'earth' && (
        <>
          <section className="script stack">
            <div className="eyebrow">Lumen</div>
            <h2>The edge of the atmosphere.</h2>
            <p>
              <span>Control</span>We thought you might say the Moon.
            </p>
            <p>
              <span>Lumen</span>I know how large the Moon is. I was surprised how little air you
              have.
            </p>
          </section>
          <div className="scene-foot stack">
            <small>Earth · Reference illustration saved in the Atlas</small>
            <button data-first className="action" onClick={() => act({ type: 'moveOn' })}>
              Visit Venus <Icon name="next" />
            </button>
          </div>
        </>
      )}
      {stage === 'venus' && (
        <>
          <section className="script stack">
            <div className="eyebrow">Venus · Lumen</div>
            <h2>From this distance I would have called them familiar.</h2>
            <p>
              <span>Control</span>Try the reference we sent you.
            </p>
          </section>
          <div className="scene-foot">
            <button
              data-first
              data-observe
              className="action"
              onClick={() => act({ type: 'look' })}
            >
              Compare atmospheres <kbd>E</kbd>
            </button>
          </div>
        </>
      )}
      {stage === 'calibrate' && <ReferencePlot run={run} act={act} />}
      {stage === 'unlock' && (
        <>
          <section className="script stack">
            <div className="eyebrow">Mission Control · Recording</div>
            <h2>When you write, tell us what surprised you.</h2>
            <p>
              <span>Lumen</span>I will. I’ve made room for the things we don’t know yet.
            </p>
          </section>
          <div className="scene-foot stack">
            <small>Band B absorbed more light in the Venus exercise. Spectrometer ready.</small>
            <button data-first className="action" onClick={() => act({ type: 'moveOn' })}>
              Open star map <Icon name="next" />
            </button>
          </div>
        </>
      )}
    </article>
  )
}
