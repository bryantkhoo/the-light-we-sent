import { useRef, useState } from 'react'
import { topics, type Topic } from '../data/topics'
import { earth, venus } from '../data/practice'
import { noteLimit, type Campaign, type FieldNote } from '../engine/campaign'
import { date, voyage } from '../engine/clock'
import { bands, findingText, samples, type Observation } from '../engine/evidence'
import { edition } from '../engine/story'
import type { Act } from '../session'
import { TracePlot, TraceTable } from './Spectrum'
import { KeplerTable } from './KeplerLab'
import { Icon } from './Icon'

function Reading({ run, o }: { run: Campaign; o: Observation }) {
  return (
    <details>
      <summary>
        {date(o.year)} · {run.target.name} · Simulated spectrum
      </summary>
      <p>{findingText[o.finding]}</p>
      <TracePlot values={o.values} year={o.year} />
      <TraceTable values={o.values} year={o.year} />
      <p>
        {run.release} · {o.id} · Teaching bands. A mark starts at three times the noise. Compared
        with {o.reference === 'water' ? 'water' : 'the other gas'}.
      </p>
      <p>{o.marks.map((m, i) => bands[i] + ' ' + m).join(' · ')}</p>
    </details>
  )
}
function Records({ run }: { run: Campaign }) {
  const { reference, memory, observations, reply } = run
  const { memoryLines, thoughts, reflections } = edition(run.story)
  if (!reference.earth && !memory && !observations.length) return null
  return (
    <section>
      <h3 className="eyebrow">Atlas and Lumen’s log</h3>
      {reference.earth && (
        <details>
          <summary>2200 · Earth · Reference illustration</summary>
          <p className="thought">
            I know how large the Moon is. I didn’t know how little air there was between you and me.
          </p>
          <p>
            A thin blue edge above the clouds. The image alone cannot tell us which gases are in the
            air.
          </p>
        </details>
      )}
      {reference.venus && (
        <details>
          <summary>2200 · Venus · Practice spectra</summary>
          <p>
            Relative depth in bands A, B and C. Earth · {earth.join(', ')}. Venus ·{' '}
            {venus.join(', ')}. Band B was deeper on Venus. Simulated references, unitless.
          </p>
        </details>
      )}
      {memory && (
        <details>
          <summary>{date(voyage(run.target.ly).drawing)} · Amara’s drawing received</summary>
          <p className="thought">{memoryLines[memory][0]}</p>
        </details>
      )}
      {run.calibration && (
        <details>
          <summary>{date(voyage(run.target.ly).ready)} · CAL-01 · Practice curve</summary>
          <p>
            Days 0 to 10 · relative brightness ·{' '}
            {samples(run.dial.gapped)
              .map((s) => s ?? 'missing')
              .join(', ')}
          </p>
          <p>
            Folded at {run.dial.period} days.{' '}
            {run.calibration === 'candidate'
              ? 'Possible transit.'
              : 'Unresolved. Another cycle requested.'}{' '}
            This exercise describes a separate star.
          </p>
        </details>
      )}
      {run.archiveResult && (
        <details>
          <summary>{date(voyage(run.target.ly).ready)} · Kepler · KIC 11446443</summary>
          <p>
            Calibration only · {run.archiveResult.period} days ·{' '}
            {run.archiveResult.candidate ? 'Possible transit' : 'More cycles requested'}
          </p>
          <KeplerTable period={run.archiveResult.period} />
        </details>
      )}
      {observations.map((o) => (
        <Reading run={run} key={o.id} o={o} />
      ))}
      {observations.length > 1 && <p className="thought">{thoughts[run.target.route]}</p>}
      {reply && run.stage === 'atlas' && (
        <p className="thought">{reflections[reply.attachment].join(' ')}</p>
      )}
    </section>
  )
}
export function Notes({
  run,
  act,
  read,
}: {
  run?: Campaign
  act: Act
  read: (topic?: Topic) => void
}) {
  const [editing, edit] = useState<FieldNote>()
  const [body, write] = useState('')
  const [remove, confirm] = useState<number>()
  const [link, choose] = useState(run?.observations.at(-1)?.id ?? '')
  const [status, setStatus] = useState('')
  const input = useRef<HTMLTextAreaElement>(null)
  const { bookmarks, notes } = run?.journal ?? { bookmarks: [], notes: [] }
  function form(note?: FieldNote) {
    edit(note)
    write(note?.body ?? '')
    choose(note ? (note.observation ?? '') : (run?.observations.at(-1)?.id ?? ''))
    confirm(undefined)
    if (note) input.current?.focus()
  }
  return (
    <div className="records">
      <div>
        {!bookmarks.length && !notes.length && (
          <p>
            No notes yet.{' '}
            <button className="text" onClick={() => read()}>
              Explore the manual
            </button>
          </p>
        )}
        {!run ? (
          <p className="dim">Begin or continue a journey to write here.</p>
        ) : (
          <>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                act({ type: 'annotate', id: editing?.id, body, observation: link || undefined })
                form()
                setStatus(editing ? 'Changes recorded.' : 'Note added.')
              }}
            >
              <label htmlFor="journal">Private note</label>
              <textarea
                rows={4}
                ref={input}
                id="journal"
                placeholder="What did you notice?"
                maxLength={noteLimit}
                value={body}
                onChange={(e) => {
                  write(e.target.value)
                  setStatus('')
                }}
              />
              {run.observations.length > 0 && (
                <label>
                  Link to a reading
                  <select value={link} onChange={(e) => choose(e.target.value)}>
                    <option value="">No link</option>
                    {run.observations.map((o) => (
                      <option key={o.id} value={o.id}>
                        {date(o.year)} · {run.target.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <div className="row">
                <button className="action" disabled={!body.trim()}>
                  {editing ? 'Save changes' : 'Save note'}
                </button>
                {editing && (
                  <button type="button" onClick={() => form()}>
                    Cancel
                  </button>
                )}
                <small role="status">{status}</small>
              </div>
              <small>Saved on this device. Exports include your notes.</small>
            </form>
            {notes.map((note) => {
              const reading = run.observations.find((o) => o.id === note.observation)
              return (
                <section key={note.id} className="annotation">
                  <small>Earth year {date(note.year)}</small>
                  <p>{note.body}</p>
                  {reading && <Reading run={run} o={reading} />}
                  {remove === note.id ? (
                    <div className="row">
                      <button
                        onClick={() => {
                          act({ type: 'erase', id: note.id })
                          if (editing === note) form()
                          confirm(undefined)
                          setStatus('Note removed.')
                        }}
                      >
                        Confirm removal
                      </button>
                      <button onClick={() => confirm(undefined)}>Keep</button>
                    </div>
                  ) : (
                    <div className="row">
                      <button className="text" onClick={() => form(note)}>
                        Edit note
                      </button>
                      <button onClick={() => confirm(note.id)}>Remove note</button>
                    </div>
                  )}
                </section>
              )
            })}
          </>
        )}
      </div>
      {run && (
        <div>
          {bookmarks.length > 0 && (
            <section>
              <h3 className="eyebrow">Pinned entries</h3>
              {bookmarks.map((t) => (
                <button className="saved-topic" key={t} onClick={() => read(t)}>
                  <Icon name="pin" />
                  {topics[t].title}
                </button>
              ))}
            </section>
          )}
          <Records run={run} />
        </div>
      )}
    </div>
  )
}
