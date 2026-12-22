import type { ReactNode } from 'react'
import { earth, venus, practice } from '../data/practice'
import { topics, type Topic } from '../data/topics'
import { currentValues, type Campaign } from '../engine/campaign'
import { bands, templates, phase } from '../engine/evidence'
import { kepler, photometry } from '../engine/kepler'
import { date, preview, voyage, BIRTH, DRAWING } from '../engine/clock'
import { planetFor } from '../data/catalogue'

const gold = 'var(--gold)',
  mint = 'var(--mint)',
  dim = 'var(--dim)'
function Plot({ children, caption }: { children: ReactNode; caption: string }) {
  return (
    <figure className="lesson-plot">
      <svg aria-hidden="true" viewBox="0 0 360 112" fill="none" strokeWidth="2">
        {children}
      </svg>
      <figcaption>{caption}</figcaption>
    </figure>
  )
}
function ReplyExample({ run, after }: { run?: Campaign; after: boolean }) {
  const live = run?.keepsakes.includes('drawing')
  const ly = live ? run!.target.ly : 12
  const rows = [preview(ly, false), preview(ly, true)]
  return (
    <figure className="delivery">
      <figcaption>
        {live ? run!.target.name : 'Practice route'} · {date(ly)} light-years
        <br />
        Sent {DRAWING} at age six · Intercepted {date(voyage(ly).drawing)}
      </figcaption>
      <table>
        <caption>Earth years · age at delivery</caption>
        <thead>
          <tr>
            <th>Wait</th>
            <th>Send</th>
            <th>Earth</th>
            <th>Age</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className={Number(after) === i ? 'selected' : ''}>
              <td>{i * 8} yr</td>
              <td>{date(row.sent)}</td>
              <td>{date(row.earth)}</td>
              <td>{Math.floor(row.earth - BIRTH)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
// Only drawings are modified by these actions. The lesson receives no campaign dispatcher.
export function Diagram({ id, after, run }: { id: Topic; after: boolean; run?: Campaign }) {
  switch (id) {
    case 'reply':
      return <ReplyExample run={run} after={after} />
    case 'earth':
      return (
        <Plot caption="Illustration · the blue air above Earth’s surface">
          <circle cx="186" cy="377" r="330" stroke="#96cfff" strokeWidth="7" fill="#213d69" />
          <path
            d="M0 21h105l6 6h52m61 5h64m-32 61h34l5-5h54"
            stroke="#636790"
            strokeDasharray="2 7"
          />
          <path
            d="M78 88h86l12-12h51l14 14h56m-119 13h58m-186-2h87"
            stroke="#afcde3"
            strokeWidth="7"
          />
          {after && <path d="M170 29h-8v30h8m36 0h8V29h-8M188 3v26l-7-7m14 0-7 7" stroke={gold} />}
        </Plot>
      )
    case 'curve':
      return (
        <Plot
          caption={
            'CAL-01 · ' +
            (after ? 'Days 1 and 5 marked' : 'Day 1 marked') +
            ' · brightness falls from 100% to 99%'
          }
        >
          <path d="M14 21h332M14 78h332" stroke="#38505a" strokeDasharray="4 4" />
          <polyline
            points={practice.flux
              .map((v, i) => [20 + i * 32, v === 1 ? 21 : 78].join(','))
              .join(' ')}
            stroke={mint}
          />
          {practice.flux.map((v, i) => (
            <g key={i} transform={`translate(${20 + i * 32} ${v === 1 ? 21 : 78})`}>
              <rect x="-3" y="-3" width="6" height="6" fill={gold} />
              {(i === 1 || (i === 5 && after)) && <circle r="10" stroke={gold} />}
            </g>
          ))}
          {[1, 5, 9].map((d) => (
            <text key={d} x={20 + d * 32} y="104" fill={dim} textAnchor="middle">
              Day {d}
            </text>
          ))}
        </Plot>
      )
    case 'period':
      return (
        <Plot
          caption={
            after
              ? '4 d · days 3 and 7 are half a cycle away.'
              : '2 d · both bright and dim samples at the centre.'
          }
        >
          <path d="M180 5v97M8 55h344" stroke="#496861" strokeDasharray="3 4" />
          {[1, 3, 5, 7, 9].map((day, i) => {
            const x = after && i % 2 ? 306 : 180,
              y = 12 + i * 21
            return (
              <g key={day}>
                <text y={y + 5} x="18" fill={dim}>
                  Day {day}
                </text>
                <path d={`M90 ${y}H330`} stroke="#2f4144" />
                <rect x={x - 4} y={y - 4} width="8" height="8" fill={i % 2 ? mint : gold} />
                <text x={x + 10} y={y + 4} fill={i % 2 ? mint : gold}>
                  {i % 2 ? '1.00' : '0.99'}
                </text>
              </g>
            )
          })}
        </Plot>
      )
    case 'sky':
      return (
        <Plot
          caption={
            after
              ? 'Second view · the gold star moved farther across the sky.'
              : 'First view · the gold star is closer to the observer.'
          }
        >
          <path d="M28 24h304M28 56h304M28 88h304M80 14v84m100 0V14m100 0v84" stroke="#28313b" />
          {[
            [172, 36, 15],
            [228, 74, 76],
          ].map(([x, y, d], i) => (
            <g key={i}>
              {after && <path d={`M${x} ${y}h-${d}`} stroke={dim} strokeDasharray="3 3" />}
              <path
                transform={`translate(${x - (after ? d : 0)} ${y})`}
                d="M-10 0h20M0-10v20"
                stroke={i ? gold : mint}
                strokeWidth="4"
              />
            </g>
          ))}
        </Plot>
      )
    case 'signal':
      return (
        <Plot
          caption={
            after
              ? '12 years · wave and probe at 12 light-years.'
              : 'Emission · Earth at zero, probe at 9.6 light-years.'
          }
        >
          <path d="M70 56h240" stroke={dim} strokeDasharray="5 4" />
          <circle cx={70} cy={56} r="6" fill={mint} />
          <circle cx={70} cy={56} r={after ? 240 : 0} stroke={gold} />
          <path
            transform={`translate(${after ? 310 : 262} 56)`}
            d="M-9-9 10 0-9 9-5 0Z"
            fill={gold}
          />
          <text x="48" y="88" fill={dim}>
            Earth
          </text>
          <text x={after ? 271 : 225} y="30" fill={gold}>
            Lumen
          </text>
        </Plot>
      )
    case 'map':
      return (
        <Plot
          caption={
            after
              ? '4 years · light 4 ly, Lumen 0.8 ly.'
              : 'Start · light and Lumen leave the same place.'
          }
        >
          {Array.from({ length: 5 }, (_, i) => (
            <path key={i} d={`M${94 + 58 * i} 12v87`} stroke="#436560" strokeDasharray="3 5" />
          ))}
          {['Light', 'Lumen'].map((t, i) => {
            const y = 33 + i * 46,
              x = 94 + (after ? (i ? 46.4 : 232) : 0)
            return (
              <g key={t}>
                <text x="17" y={y + 4} fill={dim}>
                  {t}
                </text>
                <path d={`M94 ${y}H${x}`} stroke={i ? mint : gold} />
                <rect x={x - 4} y={y - 4} width="8" height="8" fill={i ? mint : gold} />
              </g>
            )
          })}
        </Plot>
      )
    case 'atlas':
      return (
        <Plot
          caption={
            after
              ? 'Simulated readings · A 4, B missing, C 1.'
              : 'Reconstruction · imagined mountains and clouds.'
          }
        >
          {after ? (
            <g stroke={mint}>
              <circle cx="180" cy="56" r="48" />
              <ellipse cx="180" cy="56" rx="23" ry="48" />
              <ellipse cx="180" cy="56" rx="48" ry="18" />
              <path d="M18 31h59l8 35h17l9-35m132 0h43l8 12h21l9-12h14" stroke={gold} />
            </g>
          ) : (
            <g>
              <circle cx="180" cy="56" r="48" fill="#327580" />
              <path d="M146 87h70l-17-20h-8l-18-23-27 39" fill="#233655" />
              <path d="M141 42h21l9-8h24m-4 16h26M143 63h15" stroke={mint} strokeWidth="5" />
            </g>
          )}
        </Plot>
      )
    default: {
      const missing = id === 'gaps' && !after
      const primary =
        id === 'venus'
          ? venus
          : id === 'gaps'
            ? [4, 1, 1]
            : templates.water.map((mark) => (mark ? 4 : 0))
      const other = id === 'venus' ? earth : templates.other.map((mark) => (mark ? 4 : 0))
      const description =
        id === 'venus'
          ? after
            ? 'Earth · A 2, B 1, C 3.'
            : 'Earth 2, 1, 3 · Venus 2, 4, 3.'
          : id === 'gaps'
            ? after
              ? 'B now measures 1. Below 3, the band is clear.'
              : 'B has no reading.'
            : after
              ? 'Water at A and B · other gas at A and C.'
              : 'Water at A and B.'
      return (
        <Plot caption={'Practice bands · ' + description}>
          {bands.map((b, i) => {
            const path = (v: number) => `M2 15h30l12 ${v * 16}h18l12 -${v * 16}h29`
            return (
              <g key={b} transform={`translate(${12 + i * 114} 0)`}>
                {missing && i === 1
                  ? Array.from({ length: 10 }, (_, i) => (
                      <path key={i} d={`M${8 + i * 9} 75l14-58`} stroke="#587179" />
                    ))
                  : !(id === 'venus' && after) && (
                      <path d={path(primary[i])} stroke={gold} strokeWidth="3" />
                    )}
                {(id === 'venus' || (id === 'spectrum' && after)) && (
                  <path d={path(other[i])} stroke={mint} strokeDasharray="4 4" />
                )}
                <text x="50" y="102" fill={dim} textAnchor="middle">
                  {b}
                </text>
              </g>
            )
          })}
        </Plot>
      )
    }
  }
}
export function Sample({ id, run }: { id: Topic; run?: Campaign }) {
  if (!run) return null
  const { dial, keplerDial, target, observations } = run
  const planet = planetFor(target)
  const live = run.stage === 'spectrum' || run.stage === 'review'
  const last = observations.at(-1)
  const n = run.comparison.selected
  const v = live ? currentValues(run)[n] : last?.values[n]
  let text: ReactNode
  if (id === 'sky' && run.model && run.stage !== 'cruise')
    text = (
      <>
        Sunlight here left home about {date(target.ly)} years ago. {Math.floor(target.ly)} years and{' '}
        {Math.round((target.ly % 1) * 12)} months separate this view from Earth.
      </>
    )
  else if (id === 'map' && (run.stage === 'map' || run.model))
    text = (
      <>
        {target.name} · {date(target.ly)} light-years. Arrival in {date(voyage(target.ly).arrival)}.
        A letter from orbit takes {date(target.ly)} years to reach Earth.
        {planet && <> Gaia DR3 · {planet.source.id}</>}
      </>
    )
  else if (id === 'signal' && run.keepsakes.includes('drawing'))
    text = (
      <>
        Amara’s drawing travelled for {date(voyage(target.ly).drawing - DRAWING)} years. It caught
        Lumen{' '}
        {voyage(target.ly).drawing < voyage(target.ly).arrival
          ? 'during the crossing'
          : 'at the destination'}
        .
      </>
    )
  else if ((id === 'curve' || id === 'period' || id === 'gaps') && run.stage === 'kepler') {
    const s = photometry[keplerDial.index]
    text = (
      <>
        Kepler · {kepler.product}. Day {s.t.toFixed(4)} after BJD {kepler.bjd}.{' '}
        {s.flux === null ? 'Excluded sample' : `Relative flux ${s.flux.toFixed(5)}`} · trial period{' '}
        {keplerDial.period} d.
      </>
    )
  } else if (
    (id === 'curve' || id === 'period' || id === 'gaps') &&
    (run.stage === 'curve' || run.calibration)
  ) {
    text = (
      <>
        CAL-01 · practice data · trial period {dial.period} d.{' '}
        {dial.marked.length
          ? dial.marked
              .map((d) => `Day ${d} · phase ${phase(d, dial.period).toFixed(3)}`)
              .join(' / ')
          : 'Choose two low points to measure the spacing.'}
      </>
    )
  }
  if ((id === 'spectrum' || id === 'gaps' || id === 'atlas') && (live || last)) {
    text = (
      <>
        {target.name} · simulation · {date(live ? run.year : last!.year)} · Band {bands[n]}.{' '}
        {v === null
          ? 'No reliable measurement.'
          : `The depth is ${v} times the noise. The threshold is 3.`}
      </>
    )
  }
  return text ? (
    <aside className="sample">
      <div className="eyebrow">Your instrument</div>
      {text}
    </aside>
  ) : null
}
export function Lesson({
  id,
  run,
  step,
  change,
  close,
}: {
  id: Topic
  run?: Campaign
  step: number
  change: (step: number) => void
  close: () => void
}) {
  const entry = topics[id]
  return (
    <div className="lesson">
      <div>
        <p className="answer">
          {step === 1 ? entry.notice : step === 2 ? entry.result : entry.answer}
        </p>
        {!step && (
          <>
            <p className="dim">{entry.limit}</p>
            <details>
              <summary>Go deeper</summary>
              {entry.deeper}
            </details>
          </>
        )}
        {step > 0 && <p className="eyebrow">Practice · time is paused</p>}
      </div>
      <div>
        <Diagram id={id} after={step === 2} run={run} />
        {step === 0 && <Sample id={id} run={run} />}
      </div>
      <div className="row">
        {step === 0 ? (
          <button className="text" onClick={() => change(1)}>
            Replay lesson
          </button>
        ) : (
          <>
            <button onClick={() => change(step - 1)}>Back</button>
            {step === 1 ? (
              <button className="action" onClick={() => change(2)}>
                {entry.try}
              </button>
            ) : (
              <button className="action" onClick={close}>
                Done
              </button>
            )}
          </>
        )}
      </div>
    </div>
  )
}
