import { useState } from 'react'
import { earth, venus } from '../data/practice'
import type { Play } from '../session'
import { usePicture } from '../art/Picture'
import { Lumen } from '../art/Lumen'
import { Highlights } from '../art/Highlights'
import { chime } from '../art/score'
import { Icon } from './Icon'
import { Help } from './Help'

const spots = [
  ['Thin blue edge', 51, 52],
  ['Clouds', 59.7, 63.2],
  ['Ocean', 64.2, 71.4],
] as const

const details = [
  'Sunlight scatters through a thin layer of air.',
  'Clouds reflect sunlight. Venus has bright clouds too.',
  'The sea looks dark until it catches the Sun.',
]
function Limb({ run, act }: Play) {
  const [wrong, setWrong] = useState(false)
  const [list, setList] = useState(false)
  const spot = run.reference.spot
  function focus(i: number) {
    if (spot !== i) chime([[78, 71, 66][i]], 0.022)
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
            {spot === i && <span className="optic" key={i} aria-hidden="true" />}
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
          <div className="reading" aria-live="polite">
            <b>{spots[spot][0]}</b>
            <span>{wrong ? 'Follow the glow above the clouds.' : details[spot]}</span>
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
  const [issue, setIssue] = useState<number>()
  const { hidden } = run.reference
  function select(band: number) {
    setIssue(!hidden && band !== 1 ? band : undefined)
    act({ type: 'reference', band })
  }
  const hint = hidden
    ? `Show ${hidden === 'earth' ? 'Earth' : 'Venus'} again to compare both lines.`
    : issue !== undefined
      ? 'Same depth here. Find the deeper gold dip.'
      : 'Choose the band where Venus blocks more light. Tap either name to hide its line.'
  return (
    <section className="reference instrument">
      <header className="row spread">
        <div>
          <div className="eyebrow">Atmospheric references · Practice data</div>
          <h2>Where does Venus block more light?</h2>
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
              setIssue(undefined)
              act({ type: 'toggle', world: w })
            }}
          >
            {w === 'earth' ? 'Earth' : 'Venus'}
          </button>
        ))}
        <span className="dim">Depth ÷ noise · unitless</span>
      </div>
      <div className="segments">
        {['A', 'B', 'C'].map((b, i) => (
          <button
            key={b}
            aria-description={`Earth ${earth[i]}, Venus ${venus[i]} in depth divided by noise`}
            className={issue === i ? 'checked' : undefined}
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
              <span className="sr">Band </span>
              {b}, {hidden === 'earth' ? '–' : earth[i]} / {hidden === 'venus' ? '–' : venus[i]}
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
  const { image, warning } = usePicture(blue ? 'earth' : 'venus')
  return (
    <article className={'opening ' + (lines ? 'comparing' : '')}>
      {warning}
      <div className="tableau" aria-hidden="true">
        <div className="look-frame">
          {!warning && <img className="limb" {...image} alt="" />}
          {!warning && !lines && <Highlights scene={blue ? 'earth' : 'venus'} />}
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
              <span>Lumen</span>I know how large the Moon is. I didn’t know how little air there was
              between you and me.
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
            <h2>I nearly mistook those clouds for home.</h2>
            <p>
              <span>Control</span>Let’s see what the clouds hide. Compare the light that gets
              through.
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
              <span>Lumen</span>How long will you wait for a letter?
            </p>
          </section>
          <div className="scene-foot stack">
            <small>Band B · Venus 4, Earth 1. Spectrometer calibrated.</small>
            <button data-first className="action" onClick={() => act({ type: 'moveOn' })}>
              Open star map <Icon name="next" />
            </button>
          </div>
        </>
      )}
    </article>
  )
}
