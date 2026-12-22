import { useState, useContext, useEffect } from 'react'
import { Earth } from '../art/Earth'
import { Still } from '../art/Motion'
import { orbitPoint } from '../engine/orbit'
import { Covered } from './Covered'
import { useSubview } from './useSubview'
import { planetFor, type Planet } from '../data/catalogue'
import { currentValues, edition } from '../engine/campaign'
import { date, voyage } from '../engine/clock'
import { bands, findingText, threshold } from '../engine/evidence'
import { diameter, gravity, materials } from '../engine/worlds'
import type { Play } from '../session'
import { Globe } from '../art/Globe'
import { OrbitSky } from '../art/CatalogueSky'
import { TracePlot, TraceTable } from './Spectrum'
import { Sources } from './Sources'
import { Help } from './Help'
import { Icon } from './Icon'

function CompareSize({
  planet: p,
  run,
  year,
  show,
}: {
  planet: Planet
  run: Play['run']
  year: number
  show: boolean
}) {
  const { value, upper, lower, status } = p.properties.pl_rade
  const earth = 136 / Math.max(1, value ?? 1)
  const width = diameter(value, earth)
  const g = gravity(p)
  return (
    <figure className="comparison stack">
      <div className="diameters">
        <svg
          role="img"
          aria-label={width ? `Estimated diameter ${value} times Earth` : 'Radius unknown'}
          viewBox="0 0 380 208"
        >
          <circle cx="82" cy="91" r={earth / 2} fill="#10274a" />
          <path d="M7 91H373" stroke="#658795" strokeDasharray="1 4" opacity=".64" />
          {width && <circle cx="278" cy="91" r={width / 2} fill={show ? '#18172d' : '#dda477'} />}
          {width &&
            [upper, lower].map((error, i) =>
              error !== null ? (
                <circle
                  key={i}
                  cx="278"
                  cy="91"
                  r={(width + error * earth) / 2}
                  fill="none"
                  stroke="white"
                  strokeDasharray="2 3"
                />
              ) : null,
            )}
          <g textAnchor="middle" fill="var(--paper)" fontSize="13">
            <text x="82" y="188">
              Earth
            </text>
            <text x="278" y="188">
              {p.name}
            </text>
            {!width && (
              <text x="278" y="91">
                Unknown
              </text>
            )}
          </g>
        </svg>
        <div
          className="earth-disk"
          aria-hidden="true"
          style={{ width: (earth / (0.89 * 380)) * 100 + '%' }}
        >
          <Earth />
        </div>
        {width && show && run.model && (
          <div className="world-disk" style={{ width: (width / (0.89 * 380)) * 100 + '%' }}>
            <Globe model={run.model} angle={run.angle} year={year} size={160} />
          </div>
        )}
      </div>
      <figcaption>
        {width
          ? `${status === 'estimated' ? 'Estimated' : 'Reported'} radius · ${value} Earth radii.`
          : 'No radius available.'}{' '}
        {upper === null && lower === null ? 'Error bounds unknown.' : ''} Discs share a scale.{' '}
        {show && 'Reconstruction · surface unknown.'}
      </figcaption>
      {g ? (
        <small>
          {g.estimated ? 'Estimated' : 'Calculated'} gravity · {g.g.toFixed(2)} g. Mass in Earths
          divided by the square of radius in Earths.
        </small>
      ) : (
        <small>
          The viewing angle is uncertain. A minimum mass cannot give us the actual gravity.
        </small>
      )}
    </figure>
  )
}

function Orbit({ p }: { p: Planet }) {
  const { pl_orbper: period, pl_orbsmax: a, pl_orbeccen: e } = p.properties
  const [phase, setPhase] = useState(0)
  const [playing, setPlaying] = useState(false)
  const covered = useContext(Covered)
  const still = useContext(Still)
  useEffect(() => {
    if (covered || still) setPlaying(false)
  }, [covered, still])
  useEffect(() => {
    if (!playing) return
    const start = performance.now() - phase * 9000
    let id = 0
    function tick(t: number) {
      const next = Math.max(0, Math.min(1, (t - start) / 9000))
      setPhase(next)
      if (next === 1) setPlaying(false)
      else id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [playing])
  if (!a.value || !period.value || e.value === null || e.value < 0 || e.value >= 1)
    return <p>Orbit shape unavailable for this star.</p>
  const ecc = e.value
  const marker = (fraction: number) => {
    const { x, y, radius } = orbitPoint(fraction, ecc)
    return { cx: 190 + 109 * x, cy: 126 + 109 * y, au: radius * a.value! }
  }
  const current = marker(phase)
  const star = 190 + 109 * ecc
  function seek(next: number) {
    setPlaying(false)
    setPhase(next)
  }
  return (
    <figure className="orbital-model stack">
      <svg
        viewBox="0 0 380 245"
        role="img"
        aria-label="Face-on orbit simulation. The star sits at one focus. Dots are equally spaced in time."
      >
        <ellipse
          cx={190}
          cy={126}
          rx={109}
          ry={109 * Math.sqrt(1 - ecc ** 2)}
          stroke="var(--mint)"
          opacity=".6"
          fill="none"
        />
        <path
          d={`M${star} 126L${current.cx} ${current.cy}`}
          stroke="var(--gold)"
          strokeDasharray="2 4"
        />
        {Array.from({ length: 24 }, (_, i) => {
          const { cx, cy } = marker(i / 24)
          return <circle key={i} cx={cx} cy={cy} r={i % 6 === 0 ? 2.7 : 1.35} fill="var(--mint)" />
        })}
        <circle className="mini-sun" cx={star} cy="126" r="8" fill="#ffe0a3" />
        <text x={star} y="154" fill="var(--paper)" fontSize="12" textAnchor="middle">
          {p.host}
        </text>
        <circle cx={current.cx} cy={current.cy} r={9} fill="var(--navy)" stroke="var(--gold)" />
        <circle cx={current.cx} cy={current.cy} r={5.5} fill="var(--gold)" />
      </svg>
      <div className="row spread">
        <span>Day {(phase * period.value).toFixed(2)}</span>
        <b>{current.au.toFixed(4)} au from star</b>
      </div>
      <div className="row">
        {!still && (
          <button
            onClick={() => {
              if (phase === 1) setPhase(0)
              setPlaying(!playing)
            }}
            aria-label={playing ? 'Pause orbit' : 'Play orbit'}
          >
            <Icon name={playing ? 'pause' : 'play'} />
          </button>
        )}
        <input
          type="range"
          min={0}
          max={1000}
          value={Math.round(1000 * phase)}
          aria-label="Trial orbit"
          aria-valuetext={`Day ${(phase * period.value).toFixed(2)}, ${current.au.toFixed(4)} au from the star`}
          onChange={(e) => seek(e.target.valueAsNumber / 1000)}
        />
        <button onClick={() => seek(0)}>Day 0</button>
      </div>
      <figcaption>
        Simulation · period {period.value} days · orbit size {a.value} au. Equal time between dots.
        Position along orbit unknown.
      </figcaption>
    </figure>
  )
}

type Layer = 'Point' | 'Orbit' | 'Evidence' | 'Reconstruction' | 'Compare size'
export function WorldView({ run, act, live = false }: Play & { live?: boolean }) {
  const { model, target, observations, angle } = run
  const [version, setVersion] = useState(observations.length - 1)
  const [layer, choose] = useState<Layer>(
    observations.length
      ? 'Reconstruction'
      : run.stage === 'spectrum'
        ? 'Evidence'
        : run.inspected.includes(target.id)
          ? 'Orbit'
          : 'Point',
  )
  const [showSources, sources] = useState(false)
  const focus = useSubview(showSources)
  if (!model) return null
  const p = planetFor(target)
  const revision = observations[version]
  const values = revision?.values ?? currentValues(run)
  const year = revision?.year ?? run.year
  const selected = layer === 'Reconstruction' || layer === 'Evidence'
  const rotate = (angle: number) => act({ type: 'rotate', angle })
  const compare = observations.length === 2
  const layers: Layer[] = ['Point']
  if (p) layers.push('Orbit')
  if (revision || run.stage === 'spectrum') layers.push('Evidence')
  if (revision) layers.push('Reconstruction')
  if (p) layers.push('Compare size')
  const composition = materials[model.family]
  if (showSources && p)
    return (
      <section className="stack">
        <button ref={focus.detail} data-back className="text" onClick={() => sources(false)}>
          <Icon name="back" />
          Back to {target.name}
        </button>
        <Sources planet={p} />
      </section>
    )
  return (
    <article className="world stack">
      {live && p && <OrbitSky at={p.source.xyz} host={p.hostId} toward={p.source} />}
      <div className="world-grid">
        <div className="stack history">
          <header className="row spread">
            <div>
              <div className="eyebrow">
                Atlas · {date(year)} · {date(target.ly)} ly
              </div>
              <h2>{target.name}</h2>
            </div>
            <Help topic="atlas" />
          </header>
          <div className="row choices layers">
            {layers.map((l) => (
              <button key={l} onClick={() => choose(l)} aria-pressed={layer === l}>
                {l}
              </button>
            ))}
          </div>
          {selected && (
            <>
              {compare && (
                <div className="row choices">
                  {observations.map((o, i) => (
                    <button key={o.id} aria-pressed={version === i} onClick={() => setVersion(i)}>
                      {i ? 'Follow-up' : 'First reading'} · {date(o.year)}
                    </button>
                  ))}
                </div>
              )}
              <div className="finding">
                <TracePlot values={values} year={year} />
                <p>{revision ? findingText[revision.finding] : 'Interpretation pending'}</p>
                <small>
                  {bands
                    .map(
                      (band, i) =>
                        band +
                        (values[i] === null
                          ? ' missing'
                          : values[i] >= threshold
                            ? ' mark'
                            : ' clear'),
                    )
                    .join(' · ')}{' '}
                  · Ocean unknown
                </small>
              </div>
              <details className="record">
                <summary>Reading and method</summary>
                <p>
                  {revision?.id ?? target.id} · {model.release} · {model.generator}
                </p>
                <TraceTable values={values} year={year} />
                {revision && (
                  <p>
                    Reference · {revision.reference}.{' '}
                    {revision.marks.map((m, i) => bands[i] + ' ' + m).join(' · ')}
                  </p>
                )}
                <p>
                  Authored exercise · {target.route} · Mark at depth / noise ≥ 3. Band letters are
                  teaching labels. Actual atmospheric composition unknown.
                </p>
                <p>
                  Assumed tilt {((model.tilt * 180) / Math.PI).toFixed(1)}°. Estimated star width{' '}
                  {model.starWidth?.toFixed(2) ?? 'unknown'}
                  {model.starWidth ? '°' : ''} at the catalogue orbit size. The scene uses stylised
                  colour and light.
                </p>
              </details>
            </>
          )}
          {layer === 'Point' && (
            <p>
              At {date(target.ly)} light-years, the planet and host blend into one point here. The
              host is {target.host}. The surface is unresolved.
            </p>
          )}
          {layer === 'Orbit' && (
            <p>
              Orbit of {p!.name} · {p!.method}. Start at the nearest point.{' '}
              {p!.properties.pl_orbeccen.value === 0
                ? 'The catalogue gives a circular orbit.'
                : 'Watch how the planet slows as it moves away from its star.'}
            </p>
          )}
          {layer === 'Compare size' && (
            <p>
              The archive estimates radius from mass. A true size comparison uses one scale. Our
              exploration camera moves closer to smaller worlds.
            </p>
          )}
          <div className="row">
            {live && (
              <button data-first className="action" onClick={() => act({ type: 'moveOn' })}>
                {compare ? 'Write with both readings' : 'Compare delivery dates'}{' '}
                <Icon name="next" />
              </button>
            )}
            {p && (
              <button
                ref={focus.trigger()}
                className="text"
                onClick={() => {
                  act({ type: 'inspect' })
                  sources(true)
                }}
              >
                Source record
              </button>
            )}
          </div>
          {live && (
            <p className="echo">
              {version === 1
                ? edition(run.story).thoughts[target.route]
                : run.memory === 'drawing'
                  ? 'I’ve done what Amara did. I chose the colours myself.'
                  : run.memory === 'promise'
                    ? 'Should I send her what I see, or what I imagine?'
                    : 'I can draw mountains here. I don’t know what they sound like.'}
            </p>
          )}
        </div>
        <div className="world-visual">
          {layer === 'Point' && (
            <figure className="unresolved">
              <i className="target-light" />
              <figcaption>
                {target.host} · {date(voyage(target.ly).arrival)} arrival
              </figcaption>
            </figure>
          )}
          {layer === 'Compare size' && p && (
            <CompareSize planet={p} run={run} year={year} show={!!revision} />
          )}
          {layer === 'Orbit' && p && <Orbit p={p} />}
          {selected && (
            <figure>
              <figcaption className="eyebrow">
                {layer === 'Reconstruction'
                  ? 'Reconstruction · ' + composition[0]
                  : 'Evidence model · schematic'}
              </figcaption>
              <Globe
                model={model}
                year={year}
                angle={angle}
                rotate={rotate}
                wire={layer === 'Evidence'}
                values={values}
              />
              <div className="row turn">
                <button aria-label="Rotate west" onClick={() => rotate((angle + 345) % 360)}>
                  ‹
                </button>
                <input
                  type="range"
                  min="0"
                  max="359"
                  aria-label="Rotate model"
                  value={angle}
                  onChange={(e) => rotate(+e.target.value)}
                />
                <button aria-label="Rotate east" onClick={() => rotate((angle + 15) % 360)}>
                  ›
                </button>
                <span>{angle}°</span>
              </div>
              <small>
                {layer === 'Reconstruction'
                  ? composition[1]
                  : 'Sparse areas indicate missing wavelengths. Each band stands for a range of light.'}
              </small>
            </figure>
          )}
        </div>
      </div>
    </article>
  )
}
