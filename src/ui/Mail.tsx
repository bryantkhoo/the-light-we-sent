import { Picture, usePicture } from '../art/Picture'
import { Globe } from '../art/Globe'
import { annotations, leads } from '../engine/story'
import { WorldView } from './WorldView'
import { Home } from './Home'
import { KeplerTable } from './KeplerLab'
import { planetFor } from '../data/catalogue'
import { Term } from './Help'
import { useState, type Ref } from 'react'
import { useSubview } from './useSubview'
import { BIRTH, date, preview, PIER } from '../engine/clock'
import {
  archive,
  finished,
  edition,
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
import { Years } from './Years'
import { Icon } from './Icon'

export function Whale({ second = false }: { second?: boolean }) {
  const [big, setBig] = useState(false)
  const { image, warning } = usePicture(second ? 'return' : 'whale')
  if (warning) return warning
  return (
    <button
      className={'whale' + (big ? ' enlarge' : '')}
      onClick={() => setBig(!big)}
      aria-label={second ? 'Enlarge second drawing' : 'Enlarge drawing'}
      aria-pressed={big}
    >
      <img {...image} />
    </button>
  )
}

export function Letter({ run, act }: { run: Campaign; act?: Act }) {
  const { question, memoryLines } = edition(run.story)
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
            <span className="dim">Lumen · What shall I write back?</span>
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
            <small>Saved for my reply · I’ll check the starlight first.</small>
          </div>
        ) : run.memory ? (
          <p className="thought">{memoryLines[run.memory][0]}</p>
        ) : null}
      </div>
      <Whale />
    </article>
  )
}

export function Attachments({ run, picture = false }: { run: Campaign; picture?: boolean }) {
  return (
    <div className="attachments stack">
      <div className="eyebrow">
        {run.target.name} · {run.observations.length === 2 ? 'Both traces' : 'One trace'}
      </div>
      {picture && run.model && (
        <figure className="attached-world">
          <Globe
            model={run.model}
            year={run.observations.at(-1)!.year}
            angle={run.report?.image?.angle ?? run.angle}
            size={120}
          />
          <figcaption>
            Reconstruction · imagined appearance
            <br />
            <small>{run.target.name} · Surface unknown</small>
          </figcaption>
        </figure>
      )}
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
  const focus = useSubview(review)
  const personal =
    run.story === 'first-light-1'
      ? 'Alternate personal line'
      : {
          sound: 'Mention the rain',
          drawing: 'Tell her about the blue',
          promise: 'Promise to look for blue',
        }[run.memory!]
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
        <p className="prose" aria-live={act ? 'polite' : undefined}>
          {report?.text ?? reportText(run)}
        </p>
        <p className="signature">— Lumen</p>
        {act && <Term topic="reply">How long will the letter take?</Term>}
        {act &&
          (review ? (
            <div className="row">
              <button className="action" onClick={() => act({ type: 'send' })}>
                Send to Earth · {date(earth)} <Icon name="mail" />
              </button>
              <button ref={focus.detail} data-back onClick={() => setReview(false)}>
                Edit
              </button>
            </div>
          ) : (
            <>
              <div>
                <button
                  aria-pressed={!draft.personal}
                  onClick={() => act({ type: 'edit', draft: { personal: !draft.personal } })}
                >
                  {personal}
                </button>
                <button
                  aria-pressed={draft.picture}
                  onClick={() => act({ type: 'edit', draft: { picture: !draft.picture } })}
                >
                  Attach reconstruction
                </button>
                {observations.at(-1)?.finding !== 'uncertain' && (
                  <button
                    aria-pressed={draft.uncertain}
                    onClick={() => act({ type: 'edit', draft: { uncertain: !draft.uncertain } })}
                  >
                    Say I’m still unsure
                  </button>
                )}
              </div>
              <div className="row">
                <button ref={focus.trigger()} className="action" onClick={() => setReview(true)}>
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
      <Attachments run={run} picture={report ? !!report.image : draft.picture} />
    </article>
  )
}

export function ReturnSignal({ run, act }: Play) {
  const report = archive(run).find((s) => s.id === 'report')!
  const { returned } = preview(run.target.ly, finished(run))
  return (
    <article className="stack outbound">
      <header>
        <div className="eyebrow">To Amara · {run.target.name} to Earth</div>
        <h2>On the way home</h2>
      </header>
      <SignalView signal={report} target={run.target} forecast animate />
      <p className="time-passed">
        She was six when she wrote. She’d be <b>{Math.floor(report.reception - BIRTH)}</b> when my
        letter reaches Earth.
      </p>
      <div className="row spread">
        <span>Earliest answer · {date(returned)}</span>
        <button className="action" onClick={() => act({ type: 'advance' })}>
          Advance to reply <Icon name="next" />
        </button>
      </div>
    </article>
  )
}

function MarkedTrace({ run }: { run: Campaign }) {
  const o = run.observations.at(-1)!
  const [at] = annotations[run.report!.finding]
  return (
    <figure className="annotated stack">
      <figcaption className="eyebrow">Amara’s marked copy · {run.target.name}</figcaption>
      <div className="pencil">
        <TracePlot values={o.values} year={o.year} />
        <svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true">
          <g
            transform={`translate(${at * 100} 0)`}
            fill="none"
            stroke="#ff997b"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          >
            <path d="M77 19C50 4 13 13 11 42S39 88 72 70 94 20 59 16" />
            <path d="M76 23C45 4 4 21 16 57S87 78 89 45" opacity=".52" />
          </g>
        </svg>
      </div>
      <p className="annotation">{'“' + run.reply!.detail + '”'}</p>
    </figure>
  )
}

export function Reply({
  run,
  act,
  muted,
  audio,
}: {
  run: Campaign
  act?: Act
  muted: boolean
  audio?: () => void
}) {
  const reply = run.reply!
  const [view, setView] = useState(false)
  const sound = reply.attachment === 'sound',
    drawing = reply.attachment === 'drawing'
  const label = drawing
    ? 'Place both drawings together'
    : sound
      ? 'Listen over the planet'
      : 'Open marked copy'
  return (
    <article className={'answer stack ' + reply.attachment}>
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
          <div className="row">
            <button
              data-first
              data-back={view || undefined}
              className="text"
              aria-pressed={view}
              onClick={() => setView(!view)}
            >
              {view ? 'Back to the pier' : label}
            </button>
            {sound && audio && (
              <button onClick={audio}>
                <Icon name={muted ? 'muted' : 'audio'} />
                {muted ? 'Enable audio' : 'Mute audio'}
              </button>
            )}
          </div>
        </div>
        {!view ? (
          <Harbour rail={reply.rail} />
        ) : drawing ? (
          <div className="whale-pair">
            <figure>
              <Whale />
              <figcaption>2248 · Age 6</figcaption>
            </figure>
            <figure>
              <Whale second />
              <figcaption>
                {date(reply.recorded)} · Age {reply.age}
              </figcaption>
            </figure>
          </div>
        ) : sound ? (
          <figure className="quiet-world">
            <Globe model={run.model!} year={reply.reaches} angle={run.angle} />
            <figcaption>Reconstruction · {run.target.name}</figcaption>
          </figure>
        ) : (
          <MarkedTrace run={run} />
        )}
      </div>
      {sound ? <Sound rail={reply.rail} muted={muted} description={reply.detail} /> : null}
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
  audio,
  atlas = false,
}: {
  run: Campaign
  muted: boolean
  audio?: () => void
  atlas?: boolean
  act: Act
}) {
  const planet = planetFor(run.target)
  const settled = run.stage !== 'cruise' && !!run.model
  const [open, setOpen] = useState('')
  const focus = useSubview(open)
  if (open === 'years' && !atlas && run.reply)
    return <Years run={run} close={() => setOpen('')} back={focus.detail} mail />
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
          <button ref={focus.detail} className="text" onClick={() => setOpen('')}>
            <Icon name="back" />
            {atlas ? 'Atlas' : 'Mail'}
          </button>
          {found && (
            <SignalView target={run.target} signal={found} forecast={found.reception > run.year} />
          )}
          {(open === 'earth' || open === 'venus') && (
            <section className="stack">
              <h2>{open === 'earth' ? 'Earth' : 'Venus'}</h2>
              <Picture
                id={open}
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
          {open === 'reply' && <Reply run={run} muted={muted} audio={audio} />}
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
          {!atlas && run.reply && (
            <button className="text" ref={focus.trigger('years')} onClick={() => setOpen('years')}>
              Replay the years
            </button>
          )}
          {atlas && settled && (
            <button className="text" ref={focus.trigger('world')} onClick={() => setOpen('world')}>
              {run.target.name} · View layers
            </button>
          )}
          {atlas && settled && planet && (
            <button ref={focus.trigger('sky')} onClick={() => setOpen('sky')}>
              Find home
            </button>
          )}
          {atlas && run.archiveResult && (
            <button ref={focus.trigger('archive')} onClick={() => setOpen('archive')}>
              Kepler · Calibration
            </button>
          )}
          {atlas && run.lead !== undefined && (
            <p>Next observation · {leads[run.target.route].options[run.lead][0]}</p>
          )}
          {atlas && run.reference?.earth && (
            <button ref={focus.trigger('earth')} onClick={() => setOpen('earth')}>
              Earth · First image
            </button>
          )}
          {atlas && run.reference?.venus && (
            <button ref={focus.trigger('venus')} onClick={() => setOpen('venus')}>
              Venus · Reference clouds
            </button>
          )}
          {atlas && run.observations.length > 0 ? (
            <button ref={focus.trigger('readings')} onClick={() => setOpen('readings')}>
              {run.target.name} · Simulated spectra ({run.observations.length})
            </button>
          ) : null}
          {signals.map((s) => (
            <div className="mailrow" key={s.id}>
              <button className="paper" ref={focus.trigger(s.id)} onClick={() => setOpen(s.id)}>
                {names[s.id]}
              </button>
              <span>
                Sent {date(s.emission)} · {s.id === 'report' ? 'At Earth' : 'Received'}{' '}
                {date(s.reception)}
              </span>
              <button
                ref={focus.trigger(s.id + '-signal')}
                onClick={() => setOpen(s.id + '-signal')}
              >
                Follow signal
              </button>
            </div>
          ))}
          {signals.length === 0 && <small>No transmissions received</small>}
        </>
      )}
    </article>
  )
}

function NextLead({
  run,
  act,
  close,
  back,
}: Play & { close: () => void; back: Ref<HTMLButtonElement> }) {
  const { question, clue, options } = leads[run.target.route]
  const o = run.observations.at(-1)!
  return (
    <article className="stack lead">
      <div className="eyebrow">Open question · {run.target.name}</div>
      <h2>{question}</h2>
      <p>{clue}</p>
      <TracePlot values={o.values} year={o.year} />
      <h3>Which observation would you plan?</h3>
      <div className="row choices">
        {options.map(([name], i) => (
          <button
            key={i}
            aria-pressed={run.lead === i}
            onClick={() => act({ type: 'lead', option: i })}
          >
            {name}
          </button>
        ))}
      </div>
      {run.lead !== undefined && (
        <p className="mint" role="status">
          {options[run.lead][1]}
        </p>
      )}
      <small>
        {run.lead === undefined
          ? 'Choose a plan to save in the Atlas.'
          : 'Plan saved in the Atlas.'}{' '}
        Planning takes no mission time.
      </small>
      <button ref={back} data-back className="action" onClick={close}>
        <Icon name="back" />
        Back to the shore
      </button>
    </article>
  )
}

function WatchTide({
  run,
  back,
  close,
  muted,
}: {
  run: Campaign
  back: Ref<HTMLButtonElement>
  close: () => void
  muted: boolean
}) {
  const reply = run.reply!
  const bulletin = archive(run).find((s) => s.id === 'bulletin')
  const [later, select] = useState(false)
  const canCompare = !!bulletin && reply.rail === 'iron'
  const rail = later ? 'timber' : reply.rail
  const recorded = later ? PIER : reply.recorded
  const reaches = later && bulletin ? bulletin.reception : reply.reaches
  return (
    <article className="watch-tide stack">
      <div className="coast">
        <Harbour rail={rail} />
      </div>
      <div className="tide-controls stack">
        <div className="row spread">
          <div>
            <div className="eyebrow">
              {later ? 'Harbour bulletin' : 'Amara’s pier'} · {rail} rail
            </div>
            <div>
              Recorded {date(recorded)} · Received {date(reaches)}
            </div>
          </div>
          <button data-back ref={back} onClick={close}>
            <Icon name="back" />
            Back to the shore
          </button>
        </div>
        {canCompare && (
          <div className="row choices">
            <button aria-pressed={!later} onClick={() => select(false)}>
              Amara’s letter · {date(reply.recorded)}
            </button>
            <button aria-pressed={later} onClick={() => select(true)}>
              New railing · {PIER}
            </button>
          </div>
        )}
        {!later && reply.attachment === 'sound' && (
          <Sound rail={reply.rail} muted={muted} description={reply.detail} />
        )}
      </div>
    </article>
  )
}

export function Ending({
  run,
  act,
  open,
  exit,
  muted,
}: Play & { open: () => void; exit: () => void; muted: boolean }) {
  const [view, show] = useState<'' | 'tide' | 'lead' | 'years'>('')
  const focus = useSubview(view)
  const reflection = edition(run.story).reflections[run.reply!.attachment]
  const future = PIER + run.target.ly
  const pending = !archive(run).some((s) => s.id === 'bulletin')
  if (view === 'years') return <Years run={run} close={() => show('')} back={focus.detail} />
  if (view === 'tide')
    return <WatchTide run={run} back={focus.detail} close={() => show('')} muted={muted} />
  if (view === 'lead')
    return <NextLead run={run} act={act} close={() => show('')} back={focus.detail} />
  return (
    <article className="ending stack">
      <div className="coast">
        <Harbour rail={run.reply!.rail} decorative />
      </div>
      <div className="eyebrow">Lumen · First Light · {date(run.reply!.reaches)}</div>
      <h2>{reflection[0]}</h2>
      <p className="prose">{reflection[1]}</p>
      <div className="shore-actions stack">
        <button className="action" onClick={open}>
          Reopen the Atlas <Icon name="atlas" />
        </button>
        <div className="row shore-replay">
          <button ref={focus.trigger('tide')} className="text" onClick={() => show('tide')}>
            <Icon name="tide" /> Watch the tide
          </button>
          <button ref={focus.trigger('years')} className="text" onClick={() => show('years')}>
            <Icon name="replay" /> Replay the years
          </button>
        </div>
        <button ref={focus.trigger('lead')} className="text" onClick={() => show('lead')}>
          Follow a lead · {leads[run.target.route].question}
        </button>
        {pending ? (
          <div className="row">
            <button onClick={() => act({ type: 'nextSignal' })}>Advance to next signal</button>
            <small>
              {date(future)} · +{date(future - run.year)} years
            </small>
          </div>
        ) : (
          <span className="dim">Harbour bulletin · Received {date(future)} · In Mail</span>
        )}
        <button onClick={exit}>Save and exit</button>
      </div>
    </article>
  )
}
