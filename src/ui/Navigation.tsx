import { useEffect, useState } from 'react'
import { useSubview } from './useSubview'
import { Bearings, OrbitSky, allSky } from '../art/CatalogueSky'
import { Lumen } from '../art/Lumen'
import { challenges, planetFor, planets } from '../data/catalogue'
import { LAUNCH, date, distance, position, preview, transmissions, voyage } from '../engine/clock'
import { archive } from '../engine/campaign'
import type { Play } from '../session'
import { Help } from './Help'
import { Icon } from './Icon'
import { SignalView } from './Signal'

export function MapView({ run, act, sources }: Play & { sources: () => void }) {
  const p = planetFor(run.target)!
  const [review, setReview] = useState(false)
  const focus = useSubview(review)
  const [wait, setWait] = useState(false)
  const { arrival, path } = voyage(p.ly)
  const { sent, earth } = preview(p.ly, wait)
  const choose = (id: string) => act({ type: 'select', id })
  const offset = planets.indexOf(p)
  if (review)
    return (
      <article className="stack confirm-route">
        <div className="row spread">
          <h2>Set course for {p.name}?</h2>
          <button data-back ref={focus.detail} className="text" onClick={() => setReview(false)}>
            <Icon name="back" />
            Cancel
          </button>
        </div>
        <div className="split">
          <div className="stack">
            <h3>
              Leave in {LAUNCH} · Arrive {date(arrival)}
            </h3>
            <p>
              Travel {date(p.ly)} light-years at one fifth of light speed. Once I leave, this
              journey stays on the chosen course.
            </p>
            <h3>Forecast a report</h3>
            <div className="row choices">
              <button aria-pressed={!wait} onClick={() => setWait(false)}>
                First reading
              </button>
              <button aria-pressed={wait} onClick={() => setWait(true)}>
                Wait 8 years
              </button>
            </div>
            <p>
              After arrival and first contact, I could send in <b>{date(sent)}</b>. Earth could
              receive it in <b>{date(earth)}</b>.
            </p>
            <button className="action" onClick={() => act({ type: 'launch' })}>
              Launch to {p.name} <Icon name="next" />
            </button>
          </div>
          <SignalView
            key={sent}
            target={p}
            forecast
            signal={transmissions(path, sent).find((s) => s.id === 'report')!}
          />
        </div>
      </article>
    )
  return (
    <article className="stack navigation">
      <header className="row spread">
        <div>
          <div className="eyebrow">Star map · Looking out from Earth</div>
          <h2>Choose a star</h2>
        </div>
        <Help topic="map" />
      </header>
      <div className="map-layout">
        <div>
          <div className="bearings">
            <Bearings />
            {planets.map((s) => {
              const at = allSky(s.source)
              return (
                <button
                  className="beacon"
                  key={s.id}
                  style={{ left: at.x * 100 + '%', top: at.y * 100 + '%' }}
                  aria-label={'Locate ' + s.host}
                  aria-pressed={p === s}
                  onClick={() => choose(s.id)}
                >
                  <i />
                  <span>{s.host}</span>
                </button>
              )
            })}
          </div>
          <small className="map-credit">
            Sky bearings · Hammer projection · ESA/Gaia/DPAC · DR3
          </small>
          <div className="destinations" aria-label="Destinations by distance" role="group">
            {planets.map((s) => (
              <div className="route" key={s.id}>
                <button
                  aria-pressed={p === s}
                  data-first={p === s ? '' : undefined}
                  onKeyDown={(e) => {
                    const dir = ['ArrowLeft', 'ArrowUp'].includes(e.key)
                      ? -1
                      : ['ArrowRight', 'ArrowDown'].includes(e.key)
                        ? 1
                        : 0
                    if (!dir) return
                    e.preventDefault()
                    const idx = (planets.indexOf(s) + dir + planets.length) % planets.length
                    choose(planets[idx].id)
                    e.currentTarget
                      .closest('.destinations')!
                      .querySelectorAll<HTMLButtonElement>('.route>button:first-child')
                      [idx].focus()
                  }}
                  onClick={() => choose(s.id)}
                >
                  {s.name}
                  <small>{date(s.ly)} ly</small>
                </button>
                <button
                  aria-pressed={run.pins.includes(s.id)}
                  aria-label={'Pin ' + s.host}
                  title={'Pin ' + s.host}
                  onClick={() => act({ type: 'pin', id: s.id })}
                >
                  <Icon name="pin" />
                </button>
              </div>
            ))}
          </div>
          <div className="pinrow">
            {run.pins.length < 2 ? (
              'Pin two stars to switch between them.'
            ) : (
              <button className="text" onClick={() => choose(run.pins.find((id) => id !== p.id)!)}>
                Switch to {planets.find((s) => s.id === run.pins.find((id) => id !== p.id))!.host}{' '}
                <Icon name="next" />
              </button>
            )}
          </div>
        </div>
        <section className="stack selected-star" aria-live="polite">
          <div>
            <small className="eyebrow">
              0{offset + 1} · {p.route} · {date(p.ly)} light-years
            </small>
            <h3>{p.name}</h3>
          </div>
          <div className="stack question">
            <p>{challenges[p.route][0]}</p>
            <small>
              {challenges[p.route][1]}
              <br />
              Simulated spectrum · Archive calibration
            </small>
          </div>
          <dl>
            <div>
              <dt>Travel at 0.2 c</dt>
              <dd>{date(arrival - LAUNCH)} years</dd>
            </div>
            <div>
              <dt>Arrive</dt>
              <dd>{date(arrival)}</dd>
            </div>
            <div>
              <dt>Signal back</dt>
              <dd>{date(p.ly)} years</dd>
            </div>
            <div>
              <dt>First report at Earth</dt>
              <dd>{date(earth)}</dd>
            </div>
          </dl>
          <small>Earth years · First report follows arrival and first contact.</small>
          <div className="row">
            <button
              ref={focus.trigger()}
              className="action"
              onClick={() => {
                setReview(true)
                setWait(false)
              }}
            >
              Preview course <Icon name="next" />
            </button>
            <button className="text" onClick={sources}>
              Source record
            </button>
          </div>
        </section>
      </div>
    </article>
  )
}

export function Cruise({ run, act, still, paused }: Play & { still: boolean; paused: boolean }) {
  const { target } = run
  const { arrival, path } = voyage(target.ly)
  const [fraction, setFraction] = useState(still ? 1 : 0)
  const duration = 5200
  useEffect(() => {
    if (still) {
      setFraction(1)
      return
    }
    if (paused || fraction >= 1) return
    const start = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const f = Math.min(1, fraction + (now - start) / duration)
      setFraction(f)
      if (f < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [paused, still, fraction >= 1])
  const year = LAUNCH + (arrival - LAUNCH) * fraction
  const travelled = distance(position(path, year))
  return (
    <article className="stack voyage">
      <div className="eyebrow">In transit · {target.host} · 0.2 c</div>
      <h2>Earth year {date(year)}</h2>
      <p className="manifest-line">
        They sent me to carry humanity beyond the Sun. I have their languages, their seeds and
        eleven thousand recordings of rain.
      </p>
      <div
        className="journey"
        style={{ '--progress': fraction * 100 + '%' } as React.CSSProperties}
      >
        <div className="route-line" style={{ width: fraction * 100 + '%' }} />
        <Lumen className="coasting" />

        <span>Earth</span>
        <span>{target.host}</span>
      </div>
      <div className="row spread">
        <span>
          {date(travelled)} of {date(target.ly)} light-years
        </span>
        <button className="action" data-first onClick={() => act({ type: 'land' })}>
          {fraction < 1 ? 'Skip crossing' : 'Enter orbit'} <Icon name="next" />
        </button>
      </div>
    </article>
  )
}

export function Arrival({
  run,
  act,
  sources,
  home,
}: Play & { sources: () => void; home: () => void }) {
  const { target } = run
  const p = planetFor(target)
  const arrived = archive(run).find((s) => s.id === 'drawing')
  const trip = voyage(target.ly)
  return (
    <article className="arrival stack">
      {p && <OrbitSky at={p.source.xyz} host={p.hostId} />}
      <div className="eyebrow">In orbit · {date(target.ly)} light-years from Earth</div>
      <h2>{target.name}</h2>
      <div className="approach">
        <Lumen className="float" />
        <span className="target-light" aria-hidden="true" />
      </div>
      <p className="thought">
        {arrived
          ? 'I have arrived. There is a drawing in my mail.'
          : 'I have arrived. I wonder how long it will take for the silence to change.'}
      </p>
      {arrived ? (
        <small>
          Received {date(arrived.reception)}
          {arrived.reception < trip.arrival ? ' during the crossing' : ''} · Drawing saved
        </small>
      ) : (
        <small>
          Next signal · {date(trip.drawing)} · Advance {date(trip.drawing - run.year)} years
        </small>
      )}
      <div className="row">
        {arrived ? (
          <button data-first className="action" onClick={() => act({ type: 'open' })}>
            <Icon name="mail" />
            Open letter
          </button>
        ) : (
          <button data-first className="action" onClick={() => act({ type: 'receive' })}>
            Wait for signal <Icon name="next" />
          </button>
        )}
        {p && (
          <>
            <button onClick={home}>Find home</button>
            <button onClick={sources}>Source record</button>
          </>
        )}
      </div>
      {p && <small>Gaia DR3 · Fixed sky · Planet unresolved</small>}
    </article>
  )
}
