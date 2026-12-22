import { chime } from '../art/score'
import { preference, remember } from '../storage'
import { useState, type CSSProperties } from 'react'
import { evaluateFold, isDip, phase, samples } from '../engine/evidence'
import type { Dial } from '../engine/campaign'
import type { Play } from '../session'
import { Shelve } from './Survey'
import { Help, Term } from './Help'
import { Icon } from './Icon'

function levels(f: number | null) {
  return f === null ? 60 : f === 1 ? 24 : 96
}

function TimeSeries({
  dial,
  toggle,
  highlight,
}: {
  dial: Dial
  toggle: (i: number) => void
  highlight?: number
}) {
  const values = samples(dial.gapped)
  const x = (i: number) => i * 100 + 50
  return (
    <div className="timeseries">
      <span className="normal">1.00</span>
      <span className="low">0.99</span>
      <svg aria-hidden="true" viewBox="0 0 1100 120" preserveAspectRatio="none">
        {[24, 96].map((y) => (
          <path key={y} d={`M0 ${y}H1100`} stroke="var(--grid)" strokeDasharray="4 4" />
        ))}
        {values.map((f, i) =>
          i > 0 && f !== null && values[i - 1] !== null ? (
            <path
              key={i}
              d={`M${x(i - 1)} ${levels(values[i - 1])}L${x(i)} ${levels(f)}`}
              stroke="var(--gold)"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
          ) : null,
        )}
      </svg>
      {values.map((f, i) => (
        <button
          key={i}
          aria-label={`Day ${i}, ${f ?? 'missing'}`}
          style={{ '--day': i, '--level': levels(f) / 120 } as CSSProperties}
          aria-pressed={dial.marked.includes(i)}
          onClick={() => toggle(i)}
          className={(f === null ? 'missing ' : '') + (highlight === i ? 'highlight' : '')}
        >
          <i />
          <span>{i}</span>
        </button>
      ))}
    </div>
  )
}
function Fold({ dial }: { dial: Dial }) {
  // Put phase zero in the middle. Stack coincident events instead of losing points.
  const values = samples(dial.gapped)
  const count = new Map<string, number>()
  const points = values.map((f, i) => {
    const x = (phase(i, dial.period) + 0.5) % 1
    const key = Math.round(100 * x) + '-' + f
    const stack = count.get(key) ?? 0
    count.set(key, stack + 1)
    return { x: x * 96 + 2, y: levels(f) + (isDip(f) ? -1 : 1) * stack * 10, f, i }
  })
  return (
    <div
      className="folded"
      role="img"
      aria-label="Samples folded into a cycle, exact phases in sample table"
    >
      <span className="normal">1.00</span>
      <span className="low">0.99</span>
      {points.map(({ i, x, y, f }) => (
        <i
          key={i}
          title={'Day ' + i}
          style={{ left: x + '%', top: y / 1.2 + '%' }}
          className={f === null ? 'gap' : isDip(f) ? 'dip' : ''}
        />
      ))}
    </div>
  )
}
export function Curve({ run, act }: Play) {
  const { dial } = run
  const { period, marked, gapped } = dial
  const [check, setCheck] = useState(false)
  const [assisted] = useState(() => !!preference('folded'))
  const [hint, setHint] = useState(false)
  const last = marked.at(-1)
  const result = evaluateFold(period, gapped, marked)
  const values = samples(gapped)
  function adjust(patch: Partial<Dial>) {
    act({ type: 'adjust', dial: patch })
    setCheck(false)
    setHint(false)
  }
  function toggle(i: number) {
    if (!marked.includes(i)) chime([isDip(values[i]) ? 69 : 76], 0.025)
    adjust({ marked: marked.includes(i) ? marked.filter((day) => day !== i) : [...marked, i] })
  }
  function setPeriod(p: number) {
    const next = Math.min(10, Math.max(1, Math.round(p * 100) / 100))
    if (!result.accepted && evaluateFold(next, gapped, marked).accepted) chime([69, 74, 78], 0.032)
    adjust({ period: next })
  }
  const { chosen, missed, contradictions } = result
  const highlight = contradictions[0] ?? missed[0]
  const separation = chosen.length > 1 ? chosen[1] - chosen[0] : null
  return (
    <article className="instrument photometer">
      <header className="row spread">
        <div>
          <div className="eyebrow">Photometer · CAL-01 · Practice data</div>
          <h2>Choose two dips</h2>
          <small>A planet passing in front of a star can dim its light. Find the repeat.</small>
        </div>
        <Help key={gapped ? 'gaps' : 'curve'} topic={gapped ? 'gaps' : 'curve'} />
      </header>
      <div className="row spread measure">
        <span>
          Relative brightness · days
          {last !== undefined && (
            <span className="sample-readout">
              {' '}
              · Day {last} / {values[last]?.toFixed(2) ?? 'missing'}
            </span>
          )}
        </span>
        <span>
          {separation ? (
            <button className="text" onClick={() => setPeriod(separation)}>
              Try spacing · {separation} days apart
            </button>
          ) : null}
          {separation ? null : `${chosen.length} low points selected`}
        </span>
      </div>
      <TimeSeries dial={dial} toggle={toggle} highlight={check ? highlight : undefined} />
      <div className="row spread measure">
        <Term topic="period">Folded brightness</Term>
        <span className={result.accepted ? 'locked' : ''}>One cycle · centre = day 1</span>
      </div>
      <Fold dial={dial} />
      <div className="row dial">
        <label htmlFor="period">
          Period <b>{period.toFixed(2)} d</b>
        </label>
        <button aria-label="Subtract 0.01 day" onClick={() => setPeriod(period - 0.01)}>
          −
        </button>
        <input
          id="period"
          type="range"
          min="1"
          max="10"
          step=".01"
          value={period}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
              e.preventDefault()
              setPeriod(period + (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 0.01 : 0.1))
            }
          }}
          onChange={(e) => setPeriod(Math.round(+e.target.value * 10) / 10)}
        />
        <button aria-label="Add 0.01 day" onClick={() => setPeriod(period + 0.01)}>
          +
        </button>
        <button className="text" onClick={() => setPeriod(period / 2)}>
          Halve
        </button>
      </div>
      <div className="row spread feedback">
        <span role="status">
          {gapped
            ? result.ambiguous
              ? 'The missing days could hide more dips. You can ask for another cycle.'
              : 'Mark two dips and one striped gap to request another cycle.'
            : result.accepted
              ? 'The low points line up. A planet could explain the dips.'
              : !check
                ? last !== undefined && !isDip(values[last])
                  ? `Day ${last} stayed bright. Choose the bottoms of two dips.`
                  : !separation
                    ? 'Pick two low points on the upper chart. Their spacing gives you a period to try.'
                    : 'Try the spacing above or move the slider. Stack the gold diamonds in the centre.'
                : !separation
                  ? 'Select at least two low points on the top chart.'
                  : contradictions.length
                    ? `Day ${contradictions[0]} stays bright where a dip should be.`
                    : missed.length
                      ? `Day ${missed[0]} falls outside the centre. Try a shorter or longer cycle.`
                      : 'The centres almost align. Fine-tune with − or +.'}
        </span>
        {check && <button onClick={() => setHint(true)}>Hint</button>}
        <button
          className="action"
          onClick={() => {
            if (result.accepted) {
              remember('folded', 'yes')
              act({ type: 'calibrate', result: 'candidate' })
            } else setCheck(true)
          }}
        >
          {result.accepted ? 'Record candidate' : 'Test period'} <Icon name="next" />
        </button>
      </div>
      <div className="row spread example-row">
        <button
          aria-pressed={gapped}
          onClick={() =>
            adjust({ gapped: !gapped, marked: marked.filter((i) => i !== 3 && i !== 7) })
          }
        >
          {gapped ? 'Restore samples' : 'Try missing samples'}
        </button>
        {assisted && (
          <button
            onClick={() => {
              adjust({ period: 4, marked: [1, 5, 9] })
            }}
          >
            Align dips
          </button>
        )}
        {result.ambiguous && (
          <button className="text" onClick={() => act({ type: 'calibrate', result: 'ambiguous' })}>
            Leave unresolved · Request another cycle
          </button>
        )}
      </div>
      {hint ? (
        <p>Days 1, 5 and 9 are dim. Try their spacing. A planet is only one possible cause.</p>
      ) : null}
      <div className="row spread table-row">
        <details>
          <summary>Sample table · days and cycles</summary>
          <table>
            <thead>
              <tr>
                <th>Day</th>
                <th>Flux</th>
                <th>Cycle</th>
                <th>Phase</th>
                <th>Quality</th>
              </tr>
            </thead>
            <tbody>
              {values.map((f, i) => (
                <tr key={i}>
                  <td>
                    <button aria-pressed={marked.includes(i)} onClick={() => toggle(i)}>
                      Day {i}
                    </button>
                  </td>
                  <td>{f ?? '—'}</td>
                  <td>{Math.floor((i - 1) / period)}</td>
                  <td>{phase(i, period).toFixed(3)}</td>
                  <td>{f === null ? 'Missing' : 'Valid'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
        <Shelve act={act} />
      </div>
    </article>
  )
}
