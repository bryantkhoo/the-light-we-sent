import { Starlight } from '../art/Starlight'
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
    ? 'I left the dial where it was.'
    : run.returnTo === 'review'
      ? 'Eight years. I still know the shape of that first line.'
      : run.archiveResult?.candidate
        ? 'Four little shadows. Now I know when to expect the fifth.'
        : 'I’ll ask Earth for a longer recording of that star.'
  return (
    <section className="survey stack">
      {p && <OrbitSky at={p.source.xyz} host={p.hostId} toward={p.source} />}
      <header>
        <div className="eyebrow">Orbit · {date(run.target.ly)} light-years from home</div>
        <h2>{run.target.name}</h2>
      </header>
      <div className="survey-field">
        <Lumen className="float" />
        <Starlight model={run.model} star={run.target.host} />
      </div>
      <p className="thought">{remark}</p>
      <small>
        {calibration
          ? 'The photometer still shows the calibration star.'
          : `Calibration complete. Try a simulated atmosphere for ${run.target.name}.`}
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
