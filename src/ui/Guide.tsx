import { useLayoutEffect, useRef, useState } from 'react'
import { groups, topicIds, topics, type Topic } from '../data/topics'
import type { Act } from '../session'
import type { Campaign } from '../engine/campaign'
import { Icon } from './Icon'
import { Lesson } from './Lesson'
import { Notes } from './Notes'

type Tab = 'guide' | 'notes'
export function Guide({
  initial,
  demo,
  run,
  act,
  close,
}: {
  initial?: Topic
  demo?: boolean
  run?: Campaign
  act: Act
  close: () => void
}) {
  const [tab, select] = useState<Tab>('guide')
  const [topic, open] = useState(initial)
  const [step, change] = useState(demo ? 1 : 0)
  const [search, find] = useState('')
  const title = useRef<HTMLHeadingElement>(null)
  const pinned = topic && run?.journal?.bookmarks.includes(topic)
  function show(tab: Tab, topic?: Topic) {
    select(tab)
    open(topic)
    change(0)
  }
  const matches = topicIds.filter((t) =>
    [topics[t].title, topics[t].words, topics[t].section]
      .join(' ')
      .toLowerCase()
      .includes(search.toLowerCase().trim()),
  )
  useLayoutEffect(() => {
    const modal = title.current?.closest('dialog')
    // Native dialog initial focus is assigned on open, after this component mounts.
    if (modal) {
      modal.scrollTop = 0
      title.current?.focus({ preventScroll: true })
    }
  }, [tab, topic, step])
  return (
    <article className="notebook">
      <div className="row spread">
        <div className="row">
          <button aria-pressed={!topic && tab === 'guide'} onClick={() => show('guide')}>
            <Icon name="guide" />
            Field guide
          </button>
          <button aria-pressed={!topic && tab === 'notes'} onClick={() => show('notes')}>
            Notes
          </button>
        </div>
        {topic && run && (
          <button
            className="text"
            aria-pressed={pinned ?? false}
            onClick={() => act({ type: 'bookmark', topic })}
          >
            <Icon name="pin" />
            {pinned ? 'Unpin' : 'Pin entry'}
          </button>
        )}
      </div>
      <header>
        {topic && (
          <div className="eyebrow">
            {topics[topic].section}
            {step > 0 ? ' · Lesson ' + step + '/2' : ''}
          </div>
        )}
        <h2 ref={title} tabIndex={-1} data-dialog-focus="" aria-live="polite">
          {topic ? topics[topic].title : tab === 'guide' ? 'Field guide' : 'Notes'}
        </h2>
      </header>
      {topic ? (
        <Lesson id={topic} step={step} run={run} change={change} close={close} />
      ) : tab === 'notes' ? (
        <Notes run={run} act={act} read={(t) => show('guide', t)} />
      ) : (
        <>
          <input
            type="search"
            aria-label="Search field guide"
            value={search}
            placeholder="Search for dip, air, delay…"
            onChange={(e) => find(e.target.value)}
          />
          <div className="topic-list">
            {groups.map((group) => {
              const groupTopics = matches.filter((id) => topics[id].section === group)
              return !groupTopics.length ? null : (
                <section key={group}>
                  <h3 className="eyebrow">{group}</h3>
                  {groupTopics.map((t) => (
                    <button key={t} onClick={() => open(t)}>
                      {topics[t].title}
                      {run?.journal?.bookmarks.includes(t) && <Icon name="pin" />}
                    </button>
                  ))}
                </section>
              )
            })}
          </div>
          {!search && (
            <details className="controls">
              <summary>Controls and shortcuts</summary>
              <div className="stack">
                <p>
                  <b>Move</b> · Tab between controls. Enter or Space selects. Use the arrow keys to
                  change your focus on Earth, choose a star or move a slider.
                </p>
                <p>
                  <b>Observe</b> · Press E where it appears. On the practice curve, hold Shift with
                  the left or right arrow for steps of 0.01 day. Drag a globe or use its turn
                  controls.
                </p>
                <p>
                  <b>Return</b> · Escape closes a view or opens Settings. Reading the Guide takes no
                  mission time. Your device may use Escape to leave fullscreen first.
                </p>
                <p>
                  <b>Help</b> · Press ? or choose the question mark. Turn E and ? off together in
                  Settings → Single-key shortcuts.
                </p>
              </div>
            </details>
          )}
          {!matches.length && (
            <p role="status">
              No entries found.{' '}
              <button className="text" onClick={() => find('')}>
                Show all topics
              </button>
            </p>
          )}
        </>
      )}
    </article>
  )
}
