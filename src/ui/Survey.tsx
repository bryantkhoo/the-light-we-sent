import { Lumen } from '../art/Lumen'
import { OrbitSky } from '../art/CatalogueSky'
import { planetFor } from '../data/catalogue'
import { date } from '../engine/clock'
import type { Play } from '../session'
import { Icon } from './Icon'

export function Survey({ run, act }: Play) {
  const p = planetFor(run.target)
  const calibration = run.returnTo === 'curve' || run.returnTo === 'kepler'
  const remark = calibration
    ? 'I’ve left the instrument just as it was.'
    : run.returnTo === 'review'
      ? 'There is a second reading now.'
      : run.archiveResult?.candidate
        ? 'The dip returns. I like knowing when to look.'
        : 'I’d like to watch that star a little longer.'
  return (
    <section className="survey stack">
      {p && <OrbitSky at={p.source.xyz} host={p.hostId} />}
      <header>
        <div className="eyebrow">Orbit · {date(run.target.ly)} light-years from home</div>
        <h2>{run.target.name}</h2>
      </header>
      <div className="survey-field">
        <Lumen className="float" />
        <div className="distant">
          {run.inspected.includes(run.target.id) && p && <i />}
          <span className="target-light" />
          <span>{run.target.host}</span>
        </div>
      </div>
      <p className="thought">{remark}</p>
      <small>
        {calibration
          ? 'The photometer holds a separate calibration star.'
          : 'The planet is unresolved. The next reading is a simulation.'}
      </small>
      <button data-first data-observe className="action" onClick={() => act({ type: 'look' })}>
        {calibration ? 'Resume photometer' : 'Observe atmosphere'} <kbd>E</kbd>
      </button>
    </section>
  )
}
export function Shelve({ act }: Pick<Play, 'act'>) {
  return (
    <button className="text shelve" onClick={() => act({ type: 'shelve' })}>
      <Icon name="back" />
      Back to orbit
    </button>
  )
}
