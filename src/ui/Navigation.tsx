import { useEffect, useMemo, useState } from 'react'
import { useSubview } from './useSubview'
import { Bearings, OrbitSky, allSky } from '../art/CatalogueSky'
import { Starlight } from '../art/Starlight'
import { Lumen } from '../art/Lumen'
import { challenges, planetFor, planets } from '../data/catalogue'
import {
  LAUNCH,
  date,
  distance,
  position,
  type Vec,
  preview,
  transmissions,
  voyage,
} from '../engine/clock'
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
  const pinned = planets.filter((candidate) => run.pins.includes(candidate.id))
  const gap =
    pinned.length === 2
      ? Math.abs(preview(pinned[1].ly, false).earth - preview(pinned[0].ly, false).earth)
      : 0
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
              I’ll travel {date(p.ly)} light-years at one fifth of light speed. I can’t change
              course after launch.
            </p>
            <h3>When could Earth hear from me?</h3>
            <div className="row choices">
              <button aria-pressed={!wait} onClick={() => setWait(false)}>
                First reading
              </button>
              <button aria-pressed={wait} onClick={() => setWait(true)}>
                Wait 8 years
              </button>
            </div>
            <p>
              My report could leave in <b>{date(sent)}</b>. It would reach Earth in{' '}
              <b>{date(earth)}</b>.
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
              'Pin two stars to compare delivery times.'
            ) : (
              <>
                <span>First reports · {date(gap)} years apart</span>
                <button
                  className="text"
                  onClick={() => choose(run.pins.find((id) => id !== p.id)!)}
                >
                  Switch to {planets.find((s) => s.id === run.pins.find((id) => id !== p.id))!.host}{' '}
                  <Icon name="next" />
                </button>
              </>
            )}
          </div>
        </div>
        <section className="stack selected-star" aria-live="polite">
          <div>
            <small className="eyebrow">
              0{offset + 1} · {date(p.ly)} light-years from Earth
            </small>
            <h3>{p.name}</h3>
          </div>
          <div className="stack question">
            <p>{challenges[p.route][0]}</p>
            <small>
              {challenges[p.route][1]}
              <br />
              Simulated spectrum · Kepler practice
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
          <small>Earth years · I’ll write after arrival and first contact.</small>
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
  const p = planetFor(target)!
  const { arrival, path, drawing } = voyage(target.ly)
  const [fraction, setFraction] = useState(still ? 1 : 0)
  const [holding, hold] = useState(still)
  const complete = fraction >= 1
  const duration = 9500
  useEffect(() => {
    if (still) {
      hold(true)
      setFraction(1)
    }
  }, [still])
  useEffect(() => {
    if (paused || holding || complete) return
    let last = performance.now()
    let frame = 0
    const tick = (now: number) => {
      if (now - last >= 40) {
        const elapsed = Math.min(150, now - last)
        last = now
        setFraction((f) => Math.min(1, f + elapsed / duration))
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [paused, holding, complete])
  const year = LAUNCH + (arrival - LAUNCH) * fraction
  const travelled = distance(position(path, year))
  const at = useMemo<Vec>(
    () => [p.source.xyz[0] * fraction, p.source.xyz[1] * fraction, p.source.xyz[2] * fraction],
    [p, fraction],
  )
  const behind = year - travelled
  return (
    <article className="stack voyage">
      <OrbitSky at={at} host={p.hostId} toward={p.source} />
      <div className="eyebrow">Crossing to {target.host} · 0.2 c</div>
      <h2>Earth year {date(year)}</h2>
      <p className="manifest-line">
        They sent me out to keep a part of Earth safe. I carry seeds, languages and eleven thousand
        recordings of rain.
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
      <div className="row spread lookback">
        <span>
          {date(travelled)} of {date(target.ly)} light-years
        </span>
        <span>
          Light reaching me left Earth in <b>{date(behind)}</b>.
        </span>
      </div>
      <div className="row crossing-control">
        {!still && (
          <button
            aria-label={
              complete ? 'Replay crossing' : holding ? 'Resume crossing' : 'Pause crossing'
            }
            onClick={() => {
              if (complete) setFraction(0)
              hold(complete ? false : !holding)
            }}
          >
            <Icon name={holding || complete ? 'play' : 'pause'} />
          </button>
        )}
        <input
          type="range"
          aria-label="Crossing progress"
          min="0"
          max="1000"
          value={Math.round(1000 * fraction)}
          aria-valuetext={`Earth year ${date(year)}, light left Earth in ${date(behind)}`}
          onChange={(e) => {
            hold(true)
            setFraction(e.target.valueAsNumber / 1000)
          }}
        />
        <button className="action" data-first onClick={() => act({ type: 'land' })}>
          {complete ? 'Enter orbit' : 'Skip crossing'} <Icon name="next" />
        </button>
      </div>
      <small>
        {year >= drawing
          ? `Signal intercepted · ${date(drawing)} · Open in orbit`
          : 'Gaia DR3 · Sky along the route · Drag to look back in time'}
      </small>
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
      {p && <OrbitSky at={p.source.xyz} host={p.hostId} toward={p.source} />}
      <div className="eyebrow">In orbit · {date(target.ly)} light-years from Earth</div>
      <h2>{target.name}</h2>
      <div className="approach">
        <Lumen className="float" />
        <Starlight model={run.model} star={target.host} />
      </div>
      <p className="thought">
        {arrived
          ? 'A child on Earth sent me a drawing. It’s addressed to me.'
          : `If I look back now, I’ll see the Sun as it was in ${date(run.year - target.ly)}.`}
      </p>
      {arrived ? (
        <small>
          <span className="received-pip" aria-hidden="true" />
          Received {date(arrived.reception)}
          {arrived.reception < trip.arrival ? ' during the crossing' : ''} · Drawing saved
        </small>
      ) : (
        <small>
          Listen until {date(trip.drawing)} · {date(trip.drawing - run.year)} years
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
