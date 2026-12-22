import { useState } from 'react'
import { useSubview } from './useSubview'
import { BIRTH, date, preview, WINDOW } from '../engine/clock'
import { findingText } from '../engine/evidence'
import { received } from '../engine/campaign'
import type { Play } from '../session'
import { TracePlot } from './Spectrum'
import { Help } from './Help'
import { Icon } from './Icon'

export function Decision({ run, act }: Play) {
  const {
    target: { ly, name },
    observations: [entry],
  } = run
  const [wait, setWait] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const focus = useSubview(confirm)
  const chosen = preview(ly, wait)
  return (
    <article className="decision stack">
      <header className="row spread">
        <div>
          <div className="eyebrow">
            {name} · {date(ly)} light-years from home
          </div>
          <h2>When should I write?</h2>
        </div>
        <Help topic="reply" />
      </header>
      <div className="split">
        <section className="stack">
          <TracePlot values={entry.values} year={entry.year} />
          <p>{findingText[entry.finding]}</p>
          <p className="thought">
            {run.memory === 'promise'
              ? 'I promised to look. How long would she want me to keep looking?'
              : run.memory === 'drawing'
                ? 'I keep thinking about that one blue crayon. I could send her the colours I imagine.'
                : 'Eight years. She could learn to sail in eight years.'}
          </p>
        </section>
        <section className="stack">
          <div className="dim">Amara · {received(run)}</div>
          <div className="schedule">
            <div>
              <span>Compare</span>
              <span>Send</span>
              <span>At Earth</span>
            </div>
            {[false, true].map((w) => {
              const { sent, earth } = preview(ly, w)
              return (
                <button
                  data-first={!w || undefined}
                  key={+w}
                  aria-pressed={wait === w}
                  onClick={() => {
                    setWait(w)
                    setConfirm(false)
                  }}
                >
                  <span>{w ? 'Observe again' : 'Send now'}</span>
                  <span>{date(sent)}</span>
                  <span>{date(earth)}</span>
                  <i
                    style={{
                      marginLeft: ((+w * 8) / (8 + ly)) * 100 + '%',
                      width: (ly / (ly + 8)) * 100 + '%',
                    }}
                  />
                </button>
              )
            })}
          </div>
          <p aria-live="polite">
            <span className="age-line">
              Amara wrote to me when she was six. She’d read my letter at{' '}
              <b key={chosen.earth}>{Math.floor(chosen.earth - BIRTH)}</b>.
            </span>
          </p>
          <p className="dim">
            {confirm
              ? `This moves the clock to ${date(chosen.sent)}. I can’t send an earlier letter afterwards.`
              : `The next reading is ${WINDOW} years away. The mark could grow clearer or disappear.`}
          </p>
          {confirm ? (
            <div className="row">
              <button className="action" onClick={() => act({ type: 'decide', wait: true })}>
                Confirm 8 years · {date(chosen.sent)}
              </button>
              <button ref={focus.detail} data-back onClick={() => setConfirm(false)}>
                Cancel
              </button>
            </div>
          ) : (
            <button
              ref={focus.trigger()}
              className="action"
              onClick={() => (wait ? setConfirm(true) : act({ type: 'decide', wait: false }))}
            >
              {wait ? 'Spend 8 years' : 'Write now'} <Icon name="next" />
            </button>
          )}
        </section>
      </div>
    </article>
  )
}
