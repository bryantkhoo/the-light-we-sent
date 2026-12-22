import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { topicIds, type Topic } from '../data/topics'
import { preference, remember } from '../storage'
import { Icon } from './Icon'

export const HelpContext = createContext({
  explain: (_topic?: Topic, _demo?: boolean) => {},
  enabled: true,
  shortcuts: true,
  reset: 0,
  active: undefined as Topic | undefined,
})
export function Help({ topic }: { topic: Topic }) {
  const { enabled, reset } = useContext(HelpContext)
  return <Offer key={topic + '-' + reset + '-' + enabled} topic={topic} />
}
function Offer({ topic }: { topic: Topic }) {
  const { explain, enabled, active, shortcuts } = useContext(HelpContext)
  const key = 'seen.' + topic
  const [offered, offer] = useState(() => enabled && !preference(key))
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!offered) return
    if (active === topic) {
      offer(false)
      return
    }
    // Count the encounter even when the tab is closed before a choice is made.
    remember(key, 'yes')
    const el = trigger.current?.closest('article,section,main,dialog')
    const used = (event: Event) => {
      const node = event.target as Element
      if (!node.closest('.help') && node.closest('button,summary,input,select,a')) offer(false)
    }
    el?.addEventListener('click', used)
    el?.addEventListener('input', used)
    return () => {
      el?.removeEventListener('click', used)
      el?.removeEventListener('input', used)
    }
  }, [key, offered, active, topic])
  const dismiss = () => {
    trigger.current?.focus({ preventScroll: true })
    offer(false)
  }
  return (
    <div className="help" data-topic={topic}>
      {offered && (
        <>
          <button
            onClick={() => {
              dismiss()
              explain(topic, true)
            }}
          >
            Show me
          </button>
          <span aria-hidden="true">·</span>
          <button onClick={dismiss}>Try it myself</button>
        </>
      )}
      <button
        className="explain"
        aria-label="Explain this"
        title={shortcuts ? 'Explain this (?)' : 'Explain this'}
        ref={trigger}
        onClick={() => {
          dismiss()
          explain(topic)
        }}
      >
        ?
      </button>
    </div>
  )
}
export function Term({ topic, children }: { topic: Topic; children: string }) {
  const { explain } = useContext(HelpContext)
  return (
    <button className="term" onClick={() => explain(topic)}>
      {children}
    </button>
  )
}
export function Learning({ toggle, reset }: { toggle: () => void; reset: () => void }) {
  const { enabled, shortcuts } = useContext(HelpContext)
  const [done, setDone] = useState(false)
  return (
    <section className="learning">
      <h3 className="eyebrow">Learning</h3>
      <div className="row">
        <button
          aria-pressed={enabled}
          onClick={() => {
            toggle()
            setDone(false)
          }}
        >
          First-use offers · {enabled ? 'On' : 'Off'}
        </button>
        <button
          onClick={() => {
            for (const topic of topicIds) remember('seen.' + topic, '')
            reset()
            setDone(true)
          }}
        >
          Reset offers
        </button>
      </div>
      <small role="status">
        {done
          ? 'Invitations restored on this device.'
          : shortcuts
            ? 'Press ? for an explanation, or open the guide at any time.'
            : 'Open the guide or select the question mark for an explanation.'}
      </small>
    </section>
  )
}
export function OpenGuide() {
  const { explain } = useContext(HelpContext)
  return (
    <button onClick={() => explain()}>
      <Icon name="guide" />
      Guide and notes
    </button>
  )
}
