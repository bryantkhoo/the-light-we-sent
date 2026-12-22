import { useState } from 'react'
import { readBackup } from '../engine/backup'
import type { Campaign } from '../engine/campaign'
import { date } from '../engine/clock'
import { stageNames } from './stages'
import type { Session } from '../session'

function download(value: unknown, filename = 'unreadable-journey') {
  const link = document.createElement('a')
  const blob = new Blob([JSON.stringify(value, null, 2) + '\n'], { type: 'application/json' })
  link.href = URL.createObjectURL(blob)
  link.download = filename + '.json'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
function exportRun(run: Campaign) {
  download(run, 'lumen-' + run.release + '-' + run.seed + '-' + run.revision)
}
function name(s: Campaign) {
  const home = s.model || s.stage === 'map' ? s.target.name : 'Solar System'
  return home + ' · ' + date(s.year) + ' · ' + stageNames[s.stage]
}
export function Library({ session, close }: { session: Session; close: () => void }) {
  const { run, saves, unreadable, resume, dirty, loading, read, copy, temporary } = session
  const [issue, warn] = useState('')
  const [selected, select] = useState<Campaign>()
  const [reading, setReading] = useState(false)
  const busy = dirty || loading || reading
  async function inspect(file?: File) {
    if (!file) return
    select(undefined)
    warn('')
    setReading(true)
    try {
      if (file.size > 16 * 1024 * 1024) throw new Error('Choose a save smaller than 16 MB.')
      select(readBackup(await file.text()))
    } catch (e) {
      warn(e instanceof Error ? e.message : 'This file could not be read.')
    } finally {
      setReading(false)
    }
  }
  const active = run ?? saves[0]
  return (
    <section className="library">
      <h3 className="eyebrow">Local journeys</h3>
      {temporary && <p role="status">Temporary session · Export your progress before leaving.</p>}
      {saves.length > 0 && (
        <details>
          <summary>Saved journeys ({saves.length})</summary>
          {saves.map((s) => (
            <button
              className="slot"
              key={s.id}
              disabled={busy}
              onClick={() => {
                resume(s)
                close()
              }}
            >
              <span>{name(s)}</span>
              <small>
                {s.release} · seed {s.seed} · revision {s.revision}
                {run?.id === s.id ? ' · current' : ''}
              </small>
            </button>
          ))}
        </details>
      )}
      {unreadable.length > 0 && (
        <div className="recover">
          <p>Some journeys could not be opened. Their original records are still on this device.</p>
          {unreadable.map((item, i) => (
            <div key={i}>
              <small>{item.reason}</small>
              <button onClick={() => download(item.raw)}>Export unreadable save {i + 1}</button>
            </div>
          ))}
          <button disabled={busy || temporary} onClick={() => void read()}>
            Check again
          </button>
        </div>
      )}
      <div className="row">
        {active && (
          <button className="text" disabled={busy} onClick={() => exportRun(active)}>
            {run ? 'Export journey' : 'Export latest'}
          </button>
        )}
        <label className="file">
          Import journey
          <input
            type="file"
            accept=".json,application/json"
            disabled={busy}
            aria-label="Import journey"
            onChange={(e) => {
              void inspect(e.currentTarget.files?.[0])
              e.currentTarget.value = ''
            }}
          />
        </label>
      </div>
      <small>Backups include your private notes. Importing creates a separate journey.</small>
      {issue && <p role="alert">{issue}</p>}
      {selected && (
        <div className="import-review" role="status">
          <p>{name(selected)}</p>
          <small>
            {selected.release} · {selected.observations.length} readings ·{' '}
            {selected.journal?.notes.length ?? 0} notes
          </small>
          <div className="row">
            <button
              className="action"
              disabled={busy}
              onClick={() => {
                copy(selected)
                close()
              }}
            >
              Import as new journey
            </button>
            <button onClick={() => select(undefined)}>Cancel</button>
          </div>
        </div>
      )}
    </section>
  )
}
export function Recovery({ session, leave }: { session: Session; leave: () => void }) {
  const { run, error, retry, copy, inMemory, loading } = session
  const conflict = error === 'conflict'
  return (
    <section className="stack">
      <h2>
        {conflict
          ? 'Another tab saved first.'
          : error === 'read'
            ? 'Local saves unavailable.'
            : 'Couldn’t save this step.'}
      </h2>
      <p role="alert">
        {conflict
          ? 'The newer journey is safe. Keep this version separately or load the current save.'
          : error === 'read'
            ? 'Check the browser’s storage permissions. Your saved journeys have not been changed.'
            : 'The last save is intact. Check free space or storage permissions, then retry the same step.'}
      </p>
      {run && (
        <small>
          {name(run)} · {run.release} · revision {run.revision}
        </small>
      )}
      {conflict && run ? (
        <div className="row">
          <button
            className="action"
            onClick={() => {
              leave()
              copy(run)
            }}
          >
            Keep mine separately
          </button>
          <button
            onClick={() => {
              leave()
              void session.openNewer()
            }}
          >
            Load newer journey
          </button>
        </div>
      ) : (
        <button className="action" disabled={loading} onClick={retry}>
          Retry
        </button>
      )}
      <div>
        {run && (
          <button className="text" onClick={() => exportRun(run)}>
            Export current view
          </button>
        )}
        <button disabled={loading} onClick={inMemory}>
          Continue in memory
        </button>
      </div>
      <small>
        In memory, progress lasts until this tab reloads or closes. Export it to keep a copy.
      </small>
    </section>
  )
}
