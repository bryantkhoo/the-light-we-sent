import { useRef, useState } from 'react'
import {
  bands,
  findingText,
  mark,
  supported,
  templates,
  threshold,
  detect,
  type Mark,
  type Trace,
} from '../engine/evidence'
import { compared, currentValues, edition } from '../engine/campaign'
import { date } from '../engine/clock'
import type { Play } from '../session'
import { chime } from '../art/score'
import { Globe } from '../art/Globe'
import { Shelve } from './Survey'
import { Help, Term } from './Help'
import { Icon } from './Icon'

type Ref = keyof typeof templates
const options: Record<Mark, string> = { match: 'Match', mismatch: 'Mismatch', gap: 'Missing' }
const symbols = { match: '✓', mismatch: '×', gap: '—' }

export function TracePlot({
  values,
  year,
  reference,
  selected,
  onSelect,
  marks = {},
}: {
  values: Trace
  year: number
  reference?: Ref
  selected?: number
  onSelect?: (i: number) => void
  marks?: Partial<Record<number, Mark>>
}) {
  return (
    <figure className="plot">
      <figcaption>{date(year)} · Simulated · depth / noise</figcaption>
      <div className="axis">
        <span>0</span>
        <span>3</span>
        <span>5</span>
      </div>
      <div className="segments">
        {values.map((n, i) => {
          const ref = reference && templates[reference][i]
          const path = (v: number) => `M0 10H104L120 ${10 + v * 16}H180L196 10H300`
          const desc = `${bands[i]} · ${n ?? 'No data'}${marks[i] ? ' · ' + options[marks[i]] : ''}${ref === undefined ? '' : ref ? ' · mark expected' : ' · no mark expected'}`
          const piece = (
            <>
              <svg aria-hidden="true" viewBox="0 0 300 100" preserveAspectRatio="none">
                {onSelect && n !== null && (
                  <rect y="58" x="0" width="300" height="42" fill="var(--mint)" opacity=".045" />
                )}
                <path
                  d="M0 58H300"
                  stroke="var(--faint)"
                  strokeDasharray="3 6"
                  vectorEffect="non-scaling-stroke"
                />
                {n !== null && (
                  <path
                    className="measured-line"
                    d={path(n)}
                    opacity={n < threshold ? 0.67 : 1}
                    stroke="var(--gold)"
                    strokeWidth="2.4"
                    fill="none"
                    vectorEffect="non-scaling-stroke"
                  />
                )}
                {ref !== undefined && (
                  <path
                    d={path(ref ? 3 : 0)}
                    stroke="var(--mint)"
                    strokeWidth="2"
                    strokeDasharray="5 3"
                    transform="translate(0 -4)"
                    fill="none"
                    vectorEffect="non-scaling-stroke"
                  />
                )}
              </svg>
              <span>
                {bands[i]} · {n ?? '—'}{' '}
                {marks[i] && (
                  <span className="band-mark" aria-hidden="true">
                    {symbols[marks[i]]}
                  </span>
                )}
              </span>
            </>
          )
          return onSelect ? (
            <button
              className={n === null ? 'missing' : ''}
              key={i}
              aria-label={desc}
              aria-pressed={selected === i}
              onClick={() => onSelect(i)}
            >
              {piece}
            </button>
          ) : (
            <div key={i} role="img" className={n === null ? 'missing' : ''} aria-label={desc}>
              {piece}
            </div>
          )
        })}
      </div>
    </figure>
  )
}

export function TraceTable({ values, year }: { values: Trace; year: number }) {
  return (
    <table>
      <caption>Simulated · {date(year)}</caption>
      <thead>
        <tr>
          <th>Band</th>
          <th>Depth / noise</th>
          <th>Quality</th>
          <th>Water</th>
          <th>Other</th>
        </tr>
      </thead>
      <tbody>
        {values.map((n, i) => (
          <tr key={i}>
            <th>{bands[i]}</th>
            <td>{n ?? '—'}</td>
            <td>{n === null ? 'Missing' : 'Valid'}</td>
            <td>{templates.water[i] ? 'Mark' : 'Clear'}</td>
            <td>{templates.other[i] ? 'Mark' : 'Clear'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function Spectrum({ run, act }: Play) {
  const {
    target,
    comparison: { ref, selected, marks },
    year,
  } = run
  const previous = run.stage === 'review' ? run.observations[0] : undefined
  const values = currentValues(run)
  const [issue, setIssue] = useState('')
  const expected = templates[ref][selected]
  const n = values[selected]
  const done = compared(run)
  const finding = supported(values, previous?.values)
  const comparisons = useRef<Partial<Record<Ref, typeof run.comparison>>>({})
  function change(reference: Ref) {
    if (reference !== ref) {
      comparisons.current[ref] = run.comparison
      act({
        type: 'compare',
        comparison: comparisons.current[reference] ?? { ref: reference, marks: {}, selected: 0 },
      })
      setIssue('')
    }
  }
  function choose(i: number) {
    act({ type: 'compare', comparison: { selected: i } })
    setIssue('')
  }
  function classify(m: Mark) {
    if (mark(n, expected) !== m) {
      setIssue(
        n === null
          ? 'The stripes mean no reading. Choose Missing even if the reference expects a mark.'
          : m === 'gap'
            ? 'There is a reading here.'
            : n >= 3
              ? `At 3 or more, a mark is present. The reference expects ${expected ? 'a mark too.' : 'a clear band.'}`
              : `Below 3 counts as clear. The reference expects ${expected ? 'a mark.' : 'a clear band too.'}`,
      )
      return
    }
    const next = { ...marks, [selected]: m }
    const first = bands.findIndex((_, i) => !next[i])
    if (marks[selected] !== m) chime(first < 0 ? [71, 74, 78] : [64 + selected * 2], 0.029)
    act({ type: 'compare', comparison: { marks: next, selected: first < 0 ? selected : first } })
    setIssue('')
  }
  return (
    <article className="instrument spectrometer">
      <header className="row spread">
        <div>
          <div className="eyebrow">Spectrometer · {target.name} · Simulation</div>
          <h2>{previous ? 'What changed in eight years?' : 'Which bands match?'}</h2>
        </div>
        {run.model && (
          <div className="scan" aria-hidden="true">
            <Globe
              model={run.model}
              size={144}
              wire
              year={year}
              angle={run.angle}
              values={values}
            />
          </div>
        )}
        <Help topic="spectrum" />
      </header>
      <div className="row spread">
        <div className="row">
          <span className="key solid">Reading</span>
          <span className="key dotted">Reference</span>
        </div>
        <div className="row choices">
          <button aria-pressed={ref === 'water'} onClick={() => change('water')}>
            Water · A + B
          </button>
          <button aria-pressed={ref === 'other'} onClick={() => change('other')}>
            Other · A + C
          </button>
        </div>
      </div>
      <div className={'trace-group' + (previous ? ' double' : '')}>
        {previous && <TracePlot values={previous.values} year={previous.year} />}
        <TracePlot
          values={values}
          year={year}
          reference={ref}
          selected={selected}
          onSelect={choose}
          marks={marks}
        />
      </div>
      <div className="row spread">
        <div>
          <b>
            {bands[selected]} ·{' '}
            {n === null ? 'No reading' : detect(n) ? `Mark (${n})` : `Clear (${n})`}
          </b>
          <span> · Expect {expected ? 'a mark' : 'clear'}</span>
          <div className="dim">
            A dip of {threshold} or more counts as a mark.{' '}
            <Term topic="gaps">Stripes mean no data.</Term>
          </div>
        </div>
        <div className="row choices">
          {(Object.keys(options) as Mark[]).map((k) => (
            <button key={k} onClick={() => classify(k)} aria-pressed={marks[selected] === k}>
              {symbols[k]} {options[k]}
            </button>
          ))}
        </div>
      </div>
      <div className="feedback" aria-live="polite">
        {issue ? (
          <span className="gold">{issue}</span>
        ) : !done ? (
          <span>
            {Object.keys(marks).length} of 3 checked · Compare the reading with the reference. Two
            clear bands count as a match.
          </span>
        ) : (
          <>
            <p className="thought">
              {previous
                ? edition(run.story).thoughts[target.route]
                : run.memory === 'drawing'
                  ? 'Her whale has a whole sky above it. All I have of this sky is a line.'
                  : run.memory === 'promise'
                    ? 'I promised I’d look. What can I tell her for certain?'
                    : 'I wonder what the sea sounds like on a day without wind.'}
            </p>
            <div className="row">
              <button className="action" onClick={() => act({ type: 'record', finding })}>
                {findingText[finding]} <Icon name="next" />
              </button>
              <button onClick={() => act({ type: 'record', finding: 'uncertain' })}>
                {findingText.uncertain}
              </button>
            </div>
          </>
        )}
      </div>
      <div className="row spread table-row">
        <details>
          <summary>Sample table · teaching bands</summary>
          {previous && <TraceTable values={previous.values} year={previous.year} />}
          <TraceTable values={values} year={year} />
          <p>
            No laboratory wavelengths. The threshold is a practice rule. Water in air cannot
            establish an ocean.
          </p>
        </details>
        <Shelve act={act} />
      </div>
    </article>
  )
}
