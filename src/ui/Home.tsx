import { useMemo, useState } from 'react'
import { StarField } from '../art/CatalogueSky'
import { stars, type Planet } from '../data/catalogue'
import { homeDirection, project, examples, type Point } from '../engine/projection'
import { date, origin } from '../engine/clock'
import { Help } from './Guide'

const orbits = [
  ['Mercury', 0.39],
  ['Venus', 0.72],
  ['Earth', 1],
  ['Mars', 1.52],
  ['Jupiter', 5.2],
  ['Saturn', 9.58],
  ['Uranus', 19.2],
  ['Neptune', 30.1],
] as const
function SolarDiagram() {
  const [inner, setInner] = useState(true)
  const max = inner ? 2 : 32
  const items = orbits.filter(([, au]) => au <= max)
  return (
    <section className="stack">
      <h3>Solar System · schematic</h3>
      <p>
        Markers are enlarged. Each ring shows an average orbit size. The dots do not show where the
        planets were on a particular day.
      </p>
      <div className="row choices">
        <button aria-pressed={inner} onClick={() => setInner(true)}>
          Inner planets
        </button>
        <button aria-pressed={!inner} onClick={() => setInner(false)}>
          All orbits
        </button>
      </div>
      <svg
        aria-label={'Diagram of ' + items.length + ' planetary orbits'}
        width="100%"
        viewBox="0 0 720 300"
      >
        <g transform="translate(350 150)">
          <circle r="5" fill="var(--gold)" />
          {items.map(([name, au], i) => {
            const r = (au / max) * 310
            const a = 1.25 + i * 2.3
            return (
              <g key={name}>
                <ellipse
                  rx={r}
                  ry={r * 0.43}
                  fill="none"
                  stroke="var(--mint)"
                  opacity=".52"
                  strokeDasharray="3 4"
                />
                <circle
                  cx={Math.cos(a) * r}
                  cy={Math.sin(a) * r * 0.43}
                  r={name === 'Earth' ? 5 : 3}
                  fill={name === 'Earth' ? '#63d6fd' : 'var(--paper)'}
                />
              </g>
            )
          })}
        </g>
        <path stroke="var(--paper)" d="M10 265v8m0-4h77.5m0-4v8" />
        <text x="10" y="254" fill="var(--paper)">
          {max / 4} au
        </text>
      </svg>
      <p className="dim">{items.map(([n, au]) => n + ' ' + au + ' au').join(' · ')}</p>
      <small>
        1 au ≈ the distance from Earth to the Sun. Approximate orbital sizes from{' '}
        <a href="https://ssd.jpl.nasa.gov/planets/approx_pos.html" rel="noreferrer" target="_blank">
          JPL’s planetary elements
        </a>
        .
      </small>
    </section>
  )
}
type Mode = 'sun' | 'compare' | 'system'

export function Home({ planet: p, year }: { planet: Planet; year: number }) {
  const [mode, setMode] = useState<Mode>('sun')
  const [here, setHere] = useState(false)
  const { source } = p
  const { fromEarth, local, chosen, view } = useMemo(() => {
    const view = { ...homeDirection(source), width: 480, height: 236, fov: 16 }
    const fromEarth = project(stars, view, origin)
    const local = project(stars, view, source.xyz, source.id)
    return { view, fromEarth, local, chosen: examples(fromEarth, local) }
  }, [source])
  const atHome = mode === 'compare' && here
  const shown = atHome ? fromEarth : local
  const pixels = ((1 / source.pc) * view.width) / (3600 * view.fov)
  function label(star: Point, text: string, mark: string) {
    return (
      <span
        key={star.id}
        className={'star-label ' + mark}
        style={{ left: (100 * star.x) / view.width + '%', top: (100 * star.y) / view.height + '%' }}
      >
        <span>{text}</span>
      </span>
    )
  }
  return (
    <article className="stack home-chart">
      <header className="row spread">
        <div>
          <div className="eyebrow">Sky chart · Looking back from {p.host}</div>
          <h2>{p.route === 'near' ? 'The Sun in Cassiopeia' : 'The light from home'}</h2>
        </div>
        <Help topic="sky" />
      </header>
      <div className="row choices">
        <button aria-pressed={mode === 'sun'} onClick={() => setMode('sun')}>
          Find home
        </button>
        <button aria-pressed={mode === 'compare'} onClick={() => setMode('compare')}>
          Compare skies
        </button>
        <button aria-pressed={mode === 'system'} onClick={() => setMode('system')}>
          Solar System diagram
        </button>
      </div>
      <p>
        Sunlight arriving here in <b>{date(year)}</b> left home around <b>{date(year - p.ly)}</b>.
        It travelled {date(p.ly)} light-years.
      </p>
      {mode === 'system' ? (
        <SolarDiagram />
      ) : (
        <>
          {mode === 'compare' && (
            <div className="row">
              <button aria-pressed={!atHome} onClick={() => setHere(false)}>
                From {p.host}
              </button>
              <button aria-pressed={atHome} onClick={() => setHere(true)}>
                From Earth
              </button>
            </div>
          )}
          <figure className="skymap">
            <StarField points={shown} w={view.width} h={view.height} />
            {!atHome &&
              label(
                shown.find((p) => p.id === 'sun')!,
                'Sun',
                'sun',
              )}
            {mode === 'compare' &&
              chosen.map(({ a, b }, i) =>
                label(atHome ? a : b, i ? 'Far' : 'Near', i ? 'far' : 'near'),
              )}
          </figure>
          <div className="row spread">
            <small>
              16° across · North up · East left · {shown.length - (atHome ? 0 : 1)} selected stars
            </small>
            <small>ESA/Gaia/DPAC · DR3 · J2016.0 · Stars enlarged</small>
          </div>
          {mode === 'compare' ? (
            <>
              <p>
                Same direction, different observers. Compare how far the marked stars move. At home
                the Sun is our local star, outside this distant star field.
              </p>
              {chosen.length > 0 && (
                <table>
                  <thead>
                    <tr>
                      <th>From Earth</th>
                      <th>Distance</th>
                      <th>Shift on this 480 px chart</th>
                    </tr>
                  </thead>
                  <tbody>
                    {chosen.map(({ a, b }, i) => (
                      <tr key={a.id}>
                        <td>{i ? 'Far' : 'Near'}</td>
                        <td>{a.pc.toFixed(2)} pc</td>
                        <td>{Math.hypot(a.x - b.x, a.y - b.y).toFixed(2)} px</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          ) : (
            <p>
              Earth is unresolved. Even a separation of 1 au spans only about {pixels.toFixed(4)}{' '}
              pixels here. That bright point is the Sun.
            </p>
          )}
          <details>
            <summary>Star table and model limits</summary>
            <p>
              Centred on right ascension {view.ra.toFixed(3)}°, declination {view.dec.toFixed(3)}°.
              A fixed sample of nearby and bright stars. Motion, dust and the exact position within
              the system are omitted. G brightness is adjusted for distance. The Sun uses an
              approximate visual magnitude instead.
            </p>
            <table>
              <caption>Gnomonic projection · pixels from top left</caption>
              <thead>
                <tr>
                  <th>DR3 source</th>
                  <th>x</th>
                  <th>y</th>
                  <th>pc</th>
                  <th>mag</th>
                </tr>
              </thead>
              <tbody>
                {[...shown]
                  .sort((a, b) => a.g - b.g)
                  .map((s) => (
                    <tr key={s.id}>
                      <td>{s.id}</td>
                      <td>{s.x.toFixed(1)}</td>
                      <td>{s.y.toFixed(1)}</td>
                      <td>{s.pc.toFixed(2)}</td>
                      <td>{s.g.toFixed(2)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </details>
        </>
      )}
    </article>
  )
}
