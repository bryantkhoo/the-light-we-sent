import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type Ref } from 'react'
import { Picture } from '../art/Picture'
import { Lumen } from '../art/Lumen'
import { Globe } from '../art/Globe'
import { Harbour } from '../art/Shore'
import { Still } from '../art/Motion'
import { chime } from '../art/score'
import type { Campaign } from '../engine/campaign'
import { BIRTH, date, distance, position } from '../engine/clock'
import {
  correspondence,
  momentAt,
  ray,
  replayYear,
  type Correspondence,
  type Moment,
} from '../engine/replay'
import { Covered } from './Covered'
import { Icon } from './Icon'
import { Term } from './Help'

const titles: Record<Moment, string> = {
  drawn: 'Her drawing',
  caught: 'In my inbox',
  sent: 'My letter',
  opened: 'She reads it',
  answer: 'Her reply',
  news: 'Pier news',
}

function caption(run: Campaign, history: Correspondence, id: Moment) {
  const age = Math.floor(history.drawing.reception - BIRTH)
  switch (id) {
    case 'drawn':
      return 'Amara was six when she drew this whale. She wanted to know if I’d found an ocean.'
    case 'caught':
      return (
        'Amara was ' +
        age +
        ' when her drawing reached me. ' +
        (history.drawing.reception < history.arrival
          ? 'I was still on my way to ' + run.target.name + '.'
          : 'I was already in orbit around ' + run.target.name + '.')
      )
    case 'sent':
      if (run.observations.length > 1)
        return 'I waited eight years for a second look. I sent both readings so she could see what changed.'
      return history.drawing.reception === run.report!.recorded
        ? 'She was ' + age + ' when I got the whale. I sent my first reading straight back.'
        : 'Her drawing reached me on the way out. I sent my first reading as soon as I reached ' +
            run.target.name +
            '.'
    case 'opened':
      return (
        'Amara was ' +
        run.reply!.age +
        ' when my letter arrived. ' +
        (run.reply!.attachment === 'sound'
          ? 'She went down to the pier to record the sea for me.'
          : run.reply!.attachment === 'drawing'
            ? 'She drew me another whale. This time it had company.'
            : 'She wrote her next question in the margin of my readings.')
      )
    case 'news':
      return (
        'The pier had a new railing for ' + date(history.ly) + ' years before I heard about it.'
      )
    case 'answer':
      return (
        'Amara was ' +
        run.reply!.age +
        ' in the letter. By the time I could read it, she was ' +
        Math.floor(history.answer.reception - BIRTH) +
        ' on Earth.'
      )
  }
}

function Keepsake({ run, moment }: { run: Campaign; moment: Moment }) {
  if (moment === 'drawn' || moment === 'caught') return <Picture id="whale" />
  if (moment === 'sent' && run.model) {
    const image = run.report!.image
    const last = run.observations.at(-1)!
    return (
      <figure className="years-model">
        <Globe
          size={152}
          model={run.model}
          year={run.report!.recorded}
          angle={image?.angle ?? run.angle}
          wire={!image}
          values={last.values}
        />
        <figcaption>{image ? 'Reconstruction' : 'Simulated evidence'}</figcaption>
      </figure>
    )
  }
  if (moment === 'answer' && run.reply!.attachment === 'drawing') return <Picture id="return" />
  return <Harbour rail={moment === 'news' ? 'timber' : run.reply!.rail} />
}

type Frame = ReturnType<typeof momentAt>
function Paths({ history, frame }: { history: Correspondence; frame: Frame }) {
  const { start, end, ly, signals, path, arrival } = history
  const chart = useRef<HTMLDivElement>(null)
  // Use screen coordinates so the probes, dots and dates keep their shape at every width.
  const [{ width, height }, resize] = useState({ width: 600, height: 260 })
  useLayoutEffect(() => {
    const graph = chart.current!
    const watch = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width && height) resize({ width, height })
    })
    watch.observe(graph)
    return () => watch.disconnect()
  }, [])
  const x = (year: number) => (width * (year - start)) / (end - start)
  const y = (d: number) => height * (0.85 - (0.6 * d) / ly)
  const route = (until: number) => {
    const points = [start]
    if (arrival > start && arrival < until) points.push(arrival)
    points.push(until)
    return points.map((at) => x(at) + ',' + y(distance(position(path, at)))).join(' ')
  }
  const cursor = x(frame.year)
  return (
    <figure
      className="years-plot"
      role="img"
      aria-label={`Replay in ${date(frame.year)}. Lumen is ${date(frame.at)} light-years from Earth. Rising lines travel away from Earth. Falling lines carry my letter home.`}
    >
      <div ref={chart} className="years-graph" aria-hidden="true">
        <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" fill="none">
          {Array.from({ length: 5 }, (_, i) => (
            <path
              key={i}
              d={`M0 ${y((i * ly) / 4)}H${width}`}
              stroke={i === 0 ? '#708aa0' : '#39425c'}
              strokeDasharray={i === 0 ? '' : '3 5'}
            />
          ))}
          {Array.from({ length: Math.ceil(end - start) }, (_, i) => (
            <path key={i} d={`M${x(start + i)} ${y(0)}v${i % 5 === 0 ? 8 : 3}`} stroke="#99b6cc" />
          ))}
          <polyline points={route(end)} stroke="#528a89" strokeWidth="2" strokeDasharray="3 5" />
          {signals.map((s) => {
            const full = ray(s, end)!
            const progress = ray(s, frame.year)
            const dash = s.id === 'bulletin' ? '2 6' : s.id === 'report' ? '8 4' : undefined
            const color =
              s.id === 'bulletin' ? '#d5bfff' : s.id === 'report' ? 'var(--coral)' : 'var(--gold)'
            const line = (to: number, at: number) =>
              `M${x(s.emission)} ${y(full.from)}L${x(at)} ${y(to)}`
            const px = x(s.emission),
              py = y(full.from)
            return (
              <g key={s.id} stroke={color} strokeDasharray={dash}>
                <path d={line(full.to, full.at)} strokeWidth="1.5" opacity=".38" />
                {progress && (
                  <>
                    <path d={line(progress.to, progress.at)} strokeWidth="2.6" />
                    <rect
                      x={px - 3.5}
                      y={py - 3.5}
                      width="7"
                      height="7"
                      fill={color}
                      stroke="none"
                    />
                    {progress.moving ? (
                      <g
                        transform={`translate(${x(progress.at)} ${y(progress.to)})`}
                        stroke="none"
                        fill={color}
                      >
                        <circle r="12" opacity=".18" />
                        <path d="M0 -6 L6 0 L0 6 L-6 0 Z" />
                      </g>
                    ) : (
                      <circle
                        cx={x(progress.at)}
                        cy={y(progress.to)}
                        r="4.5"
                        strokeDasharray="none"
                        strokeWidth="2"
                        fill="var(--navy)"
                      />
                    )}
                  </>
                )}
              </g>
            )
          })}
          <polyline points={route(frame.year)} stroke="var(--mint)" strokeWidth="2.4" />
          <path
            d={`M${cursor} ${y(ly) - 10}V${height - 8}`}
            stroke="var(--paper)"
            strokeDasharray="2 3"
            opacity=".78"
          />
          <circle cx={cursor} cy={y(frame.at)} r="4" fill="#edfff6" />
          <path d={`M${cursor - 5} ${height}h10l-5-6Z`} fill="var(--paper)" />
        </svg>
        <div
          className="years-ship"
          style={{ left: (cursor / width) * 100 + '%', top: (y(frame.at) / height) * 100 + '%' }}
        >
          <Lumen />
        </div>
        <span className="years-label orbit-label">{date(ly)} ly</span>
        <span className="years-label origin-label">Earth</span>
      </div>
    </figure>
  )
}

export function Years({
  run,
  close,
  back,
  mail = false,
}: {
  run: Campaign
  close: () => void
  back: Ref<HTMLButtonElement>
  mail?: boolean
}) {
  const history = useMemo(() => correspondence(run)!, [run])
  const { start, end, stops } = history
  const [year, setYear] = useState(start)
  const [playing, setPlaying] = useState(false)
  const [from, begin] = useState(start)
  const covered = useContext(Covered)
  const still = useContext(Still)
  const frame = momentAt(history, year)
  const { stop, previous, next } = frame
  function seek(at: number) {
    setPlaying(false)
    setYear(Math.min(end, Math.max(start, at)))
  }
  function play() {
    const first = year === end ? start : year
    begin(first)
    setYear(first)
    setPlaying(true)
  }
  useEffect(() => {
    if (covered || still) setPlaying(false)
  }, [covered, still])
  useEffect(() => {
    if (!playing || covered || still) return
    const started = performance.now()
    let handle = 0
    let touched = 0
    let last = momentAt(history, from).stop.id
    const tick = (now: number) => {
      const at = replayYear(history, from, now - started)
      const here = momentAt(history, at).stop.id
      if (here !== last) {
        chime(here === 'sent' ? [69, 64] : [64, 69], 0.016)
        last = here
      }
      if (at >= end) {
        setYear(end)
        setPlaying(false)
        return
      }
      if (now - touched > 32) {
        setYear(at)
        touched = now
      }
      handle = requestAnimationFrame(tick)
    }
    handle = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(handle)
  }, [playing, covered, still, from, history, end])

  return (
    <article className="years" data-topic="reply">
      <header className="row spread">
        <div>
          <div className="eyebrow">
            Replay · {run.target.name} · {date(end - start)} Earth years
          </div>
          <h2>The years between us</h2>
        </div>
        <button data-back ref={back} className="text" onClick={close}>
          <Icon name="back" /> {mail ? 'Mail' : 'Back to the shore'}
        </button>
      </header>
      <div className="years-layout">
        <div className="years-instrument">
          <div className="years-year">
            <b>{date(year)}</b>
            <span>Amara on Earth · age {frame.age}</span>
            {!still && (
              <button
                aria-label={
                  playing ? 'Pause replay' : year === end ? 'Restart replay' : 'Play replay'
                }
                onClick={playing ? () => setPlaying(false) : play}
              >
                <Icon name={playing ? 'pause' : 'play'} />
                <span>{playing ? 'Pause' : year === end ? 'Restart' : 'Play'}</span>
              </button>
            )}
          </div>
          <Paths history={history} frame={frame} />
          <div className="years-controls">
            <button
              aria-label="Previous moment"
              disabled={!previous}
              onClick={() => previous && seek(previous.year)}
            >
              <Icon name="back" />
            </button>
            <input
              type="range"
              aria-label="Replay year"
              min="0"
              max="1000"
              step="1"
              value={Math.round((1000 * (year - start)) / (end - start))}
              style={{ backgroundSize: (100 * (year - start)) / (end - start) + '% 3px, 100% 3px' }}
              aria-valuetext={`Earth year ${date(year)}, Amara is ${frame.age}, Lumen is ${date(frame.at)} light-years from Earth`}
              onChange={(e) => seek(start + (e.target.valueAsNumber / 1000) * (end - start))}
              onKeyDown={(e) => {
                if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
                e.preventDefault()
                seek(year + (e.key === 'ArrowLeft' ? -1 : 1))
              }}
            />
            <button
              aria-label="Next moment"
              disabled={!next}
              onClick={() => next && seek(next.year)}
            >
              <Icon name="next" />
            </button>
          </div>
          <div className="years-key">
            <span className="mint">Lumen</span>
            <span>↗ From Earth</span>
            <span>↘ My letter</span>
            {history.signals.some((s) => s.id === 'bulletin') && <span>··· Bulletin</span>}
          </div>
          <small>
            I see Earth as it was in <b>{date(frame.earthLight)}</b>.{' '}
            <Term topic="reply">Why two dates?</Term>
          </small>
        </div>
        <section className="years-letter">
          <div className="years-illustration" key={stop.id}>
            <Keepsake run={run} moment={stop.id} />
          </div>
          <div role="status">
            <div className="eyebrow">
              {date(stop.year)} · {titles[stop.id]}
            </div>
            <p>{caption(run, history, stop.id)}</p>
          </div>
        </section>
      </div>
      <nav className="years-stops" aria-label="Letters in time order">
        {stops.map((s) => (
          <button
            key={s.id}
            onClick={() => seek(s.year)}
            aria-current={stop.id === s.id ? 'step' : undefined}
          >
            <span>{date(s.year)}</span>
            {titles[s.id]}
          </button>
        ))}
      </nav>
      <small>Drag the slider or pick a date. Higher points are farther from Earth.</small>
    </article>
  )
}
