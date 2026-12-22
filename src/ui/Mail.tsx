import { WorldView } from './WorldView'
import { Home } from './Home'
import { KeplerTable } from './KeplerLab'
import { planetFor } from '../data/catalogue'
import { useState } from 'react'
import { date, preview } from '../engine/clock'
import {
  archive,
  finished,
  memoryLines,
  question,
  received,
  reportText,
  type Campaign,
  type Memory,
} from '../engine/campaign'
import { findingText } from '../engine/evidence'
import type { Act, Play } from '../session'
import { Harbour, Sound } from '../art/Shore'
import { TracePlot, TraceTable } from './Spectrum'
import { SignalView } from './Signal'
import { Icon } from './Icon'
import { Help } from './Guide'

export function Whale() {
  const [big, setBig] = useState(false)
  return (
    <button
      className={'whale' + (big ? ' enlarge' : '')}
      onClick={() => setBig(!big)}
      aria-label="Enlarge drawing"
      aria-pressed={big}
    >
      <img
        src="/art/whale.png"
        alt="A smiling blue crayon whale under the sun, drawn on torn paper"
      />
    </button>
  )
}

export function Letter({ run, act }: { run: Campaign; act?: Act }) {
  return (
    <article className="letter split">
      <div className="stack">
        <header>
          <div className="eyebrow">{received(run)}</div>
          <h2>Amara, age 6</h2>
        </header>
        <p className="prose">{question}</p>
        {act ? (
          <div className="stack thoughts">
            <span className="dim">Lumen · Keep a thought for my reply</span>
            {(Object.keys(memoryLines) as Memory[]).map((m) => (
              <button
                key={m}
                className="action"
                onClick={() => act({ type: 'remember', memory: m })}
              >
                <Icon name="play" />
                {memoryLines[m][0]}
              </button>
            ))}
            <small>Drawing saved in the Atlas · Nothing sent yet</small>
          </div>
        ) : run.memory ? (
          <p className="thought">{memoryLines[run.memory][0]}</p>
        ) : null}
      </div>
      <Whale />
    </article>
  )
}

export function Attachments({ run }: { run: Campaign }) {
  return (
    <div className="attachments stack">
      <div className="eyebrow">
        {run.target.name} · {run.observations.length === 2 ? 'Both traces' : 'One trace'}
      </div>
      {run.observations.map((o) => (
        <div key={o.id}>
          <TracePlot values={o.values} year={o.year} />
          <details>
            <summary>{findingText[o.finding]}</summary>
            <TraceTable values={o.values} year={o.year} />
          </details>
        </div>
      ))}
    </div>
  )
}

export function Compose({ run, act }: { run: Campaign; act?: Act }) {
  const { observations, report, draft } = run
  const [review, setReview] = useState(false)
  const { sent, earth } = preview(run.target.ly, finished(run))
  return (
    <article className="split compose">
      <section className="stack">
        <header>
          <div className="eyebrow">
            {report ? 'Sent' : review ? 'Ready to send' : 'Draft'} {date(sent)} · At Earth{' '}
            {date(earth)}
          </div>
          <h2>Dear Amara,</h2>
        </header>
        <p className="prose">{report?.text ?? reportText(run)}</p>
        <p>— Lumen</p>
        {act &&
          (review ? (
            <div className="row">
              <button className="action" onClick={() => act({ type: 'send' })}>
                Send to Earth · {date(earth)} <Icon name="mail" />
              </button>
              <button onClick={() => setReview(false)}>Edit</button>
            </div>
          ) : (
            <>
              <div>
                <button
                  aria-pressed={!draft.personal}
                  onClick={() => act({ type: 'edit', draft: { personal: !draft.personal } })}
                >
                  Mention the whale
                </button>
                {observations.at(-1)?.finding !== 'uncertain' && (
                  <button
                    aria-pressed={draft.uncertain}
                    onClick={() => act({ type: 'edit', draft: { uncertain: !draft.uncertain } })}
                  >
                    Leave it open
                  </button>
                )}
              </div>
              <div className="row">
                <button className="action" onClick={() => setReview(true)}>
                  Review letter <Icon name="next" />
                </button>
                <button onClick={() => act({ type: 'back' })}>
                  <Icon name="back" />
                  Back
                </button>
              </div>
            </>
          ))}
      </section>
      <Attachments run={run} />
    </article>
  )
}

export function ReturnSignal({ run, act }: Play) {
  const report = archive(run).find((s) => s.id === 'report')!
  const { returned } = preview(run.target.ly, finished(run))
  return (
    <article className="stack">
      <h2>On the way home</h2>
      <SignalView signal={report} target={run.target} forecast />
      <div className="row spread">
        <span>Earliest answer · {date(returned)}</span>
        <button className="action" onClick={() => act({ type: 'advance' })}>
          Advance to reply <Icon name="next" />
        </button>
      </div>
    </article>
  )
}

export function Reply({ run, act, muted }: { run: Campaign; act?: Act; muted: boolean }) {
  const reply = run.reply!
  return (
    <article className="answer stack">
      <div className="split">
        <div className="stack">
          <header>
            <div className="eyebrow">
              Recorded {date(reply.recorded)} · {reply.rail} rail
              <br />
              Received {date(reply.reaches)}
            </div>
            <h2>Amara, age {reply.age}</h2>
          </header>
          <p className="prose">{reply.text}</p>
        </div>
        <Harbour rail={reply.rail} />
      </div>
      <Sound rail={reply.rail} muted={muted} />
      {act && (
        <div className="row spread">
          <small>
            {archive(run).some((s) => s.id === 'bulletin')
              ? 'Harbour bulletin filed in Mail'
              : 'Saved in the Atlas'}
          </small>
          <button className="action" onClick={() => act({ type: 'close' })}>
            Close letter <Icon name="next" />
          </button>
        </div>
      )}
    </article>
  )
}

export function Inbox({
  run,
  act,
  muted,
  atlas = false,
}: {
  run: Campaign
  muted: boolean
  atlas?: boolean
  act: Act
}) {
  const planet = planetFor(run.target)
  const settled = run.stage !== 'cruise' && !!run.model
  const [open, setOpen] = useState('')
  const names = {
    drawing: 'Amara’s drawing',
    report: 'Letter to Earth',
    reply: 'Amara’s answer',
    bulletin: 'Harbour bulletin',
  }
  const signals = archive(run).sort(
    (a, b) =>
      (a.id === 'report' ? a.emission : a.reception) -
      (b.id === 'report' ? b.emission : b.reception),
  )
  const found = signals.find((s) => open === s.id + '-signal')
  return (
    <article className="stack">
      {open ? (
        <>
          <button className="text" onClick={() => setOpen('')}>
            <Icon name="back" />
            {atlas ? 'Atlas' : 'Mail'}
          </button>
          {found && (
            <SignalView target={run.target} signal={found} forecast={found.reception > run.year} />
          )}
          {(open === 'earth' || open === 'venus') && (
            <section className="stack">
              <h2>{open === 'earth' ? 'Earth' : 'Venus'}</h2>
              <img
                src={'/art/' + open + '.png'}
                alt={
                  open === 'earth'
                    ? 'The blue edge of Earth above clouds and ocean'
                    : 'A thick cloud deck on Venus'
                }
              />
              <span className="eyebrow">2200 · Reference illustration</span>
              <p>
                {open === 'earth'
                  ? 'The atmosphere is thinner than I expected.'
                  : 'Our reference spectra differ at band B. Colour alone could not tell me that.'}
              </p>
            </section>
          )}
          {open === 'drawing' && <Letter run={run} />}
          {open === 'report' && <Compose run={run} />}
          {open === 'reply' && <Reply run={run} muted={muted} />}
          {open === 'world' && <WorldView run={run} act={act} />}
          {open === 'sky' && planet && <Home planet={planet} year={run.year} />}
          {open === 'archive' && run.archiveResult && (
            <section className="stack">
              <h2>Kepler · KIC 11446443</h2>
              <p>
                {run.archiveResult.period.toFixed(2)} days ·{' '}
                {run.archiveResult.candidate ? 'Possible transit' : 'Request more cycles'} ·
                Calibration only
              </p>
              <KeplerTable period={run.archiveResult.period} />
            </section>
          )}
          {open === 'readings' && <Attachments run={run} />}
          {open === 'bulletin' && (
            <section className="stack">
              <h2>Harbour bulletin</h2>
              <span className="eyebrow">
                Recorded 2276 · Received {date(signals.find((s) => s.id === 'bulletin')!.reception)}
              </span>
              <p>
                This morning we took out the iron railing on the old pier. The new timber is local
                oak. Thank you to the families who brought us tea in the rain.
              </p>
              <Harbour rail="timber" />
            </section>
          )}
        </>
      ) : (
        <>
          <h2>{atlas ? 'Atlas' : 'Mail'}</h2>
          {atlas && settled && (
            <button className="text" onClick={() => setOpen('world')}>
              {run.target.name} · View layers
            </button>
          )}
          {atlas && settled && planet && <button onClick={() => setOpen('sky')}>Find home</button>}
          {atlas && run.archiveResult && (
            <button onClick={() => setOpen('archive')}>Kepler · Calibration</button>
          )}
          {atlas && run.reference?.earth && (
            <button onClick={() => setOpen('earth')}>Earth · First image</button>
          )}
          {atlas && run.reference?.venus && (
            <button onClick={() => setOpen('venus')}>Venus · Reference clouds</button>
          )}
          {atlas && run.observations.length > 0 ? (
            <button onClick={() => setOpen('readings')}>
              {run.target.name} · Simulated spectra ({run.observations.length})
            </button>
          ) : null}
          {signals.map((s) => (
            <div className="mailrow" key={s.id}>
              <button className="paper" onClick={() => setOpen(s.id)}>
                {names[s.id]}
              </button>
              <span>
                Sent {date(s.emission)} · {s.id === 'report' ? 'At Earth' : 'Received'}{' '}
                {date(s.reception)}
              </span>
              <button onClick={() => setOpen(s.id + '-signal')}>Follow signal</button>
            </div>
          ))}
          {signals.length === 0 && <small>No transmissions received</small>}
        </>
      )}
    </article>
  )
}

export function Ending({ run, act, open, exit }: Play & { open: () => void; exit: () => void }) {
  return (
    <article className="stack">
      <div className="row spread">
        <div className="eyebrow">First Light · End of episode</div>
        <Help topic="atlas" />
      </div>
      <h2>I listened twice.</h2>
      <p className="prose">The second time I kept the sound of her coat.</p>
      <Harbour rail={run.reply!.rail} />
      <p>Did the first reading capture noise?</p>
      <div className="row">
        <button className="action" onClick={open}>
          Reopen the Atlas <Icon name="atlas" />
        </button>
        {!archive(run).some((s) => s.id === 'bulletin') ? (
          <button onClick={() => act({ type: 'nextSignal' })}>Advance to next signal</button>
        ) : null}
        <button onClick={exit}>Save and exit</button>
      </div>
    </article>
  )
}
