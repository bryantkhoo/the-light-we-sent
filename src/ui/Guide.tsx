import { createContext, useContext, useEffect, useState } from 'react'
import { preference, remember } from '../storage'

const topics = {
  period: [
    'How do we line up the dips?',
    'Folding stacks cycles of the same length. If the star dims every four days, low points four days apart will land in the same place.',
    'Watch for bright points at the same phase. They can rule out a shorter interval. Missing points cannot.',
  ],
  gaps: [
    'What is missing?',
    'A striped region has no reliable reading. Treat it as a missing page.',
    'We can ask for a new observation at that time or wavelength. A gap cannot rule out a signal.',
  ],
  map: [
    'How far is a light-year?',
    'A light-year measures distance. Light crosses one light-year in a year. Lumen cruises at one fifth of light speed, taking five years to go that far.',
    'Pin two stars and switch between them. Compare the time to get there with the time for a letter to get back.',
  ],
  sky: [
    'Where is Earth?',
    'The marked point is our Sun. From another star, the Sun and Earth are too close together for this view to tell them apart.',
    'Compare the same patch of sky at home and from another star. Nearby stars tend to shift more. We call this parallax.',
  ],
  earth: [
    'Why does the edge glow?',
    'Sunlight scatters in the air. Viewed edge-on, this thin layer wraps around Earth. Its name is the atmosphere.',
    'Look for the bright line above the clouds. Colour alone cannot tell us every gas in the air.',
  ],
  venus: [
    'What does colour tell us?',
    'Some gases absorb particular colours of light. Dips in a spectrum give us clues about those gases.',
    'Hide a reference, show it again and look for a change in the depth of a dip. These are practice bands.',
  ],
  signal: [
    'How far has a message travelled?',
    'A signal spreads at light speed. In one year, its front moves one light-year. The ring is a slice through that expanding sphere.',
    'Try the halfway point. The message keeps catching up even when Lumen is moving away.',
  ],
  curve: [
    'Why does a star dim?',
    'A crossing planet can block a little starlight. That’s called a transit. Two stars passing in front of each other can do it too.',
    'Find two low points. If a two-day cycle were right, the star would dim on days 3 and 7 as well.',
  ],
  spectrum: [
    'Which marks match?',
    'Light separates into wavelengths. A gas can absorb light in several regions. The gaps it leaves form a pattern.',
    'Here a mark counts at 3 times the noise. Compare the observed depth with the dotted reference. A striped band has no reading.',
  ],
  reply: [
    'How old will she be?',
    'A letter takes a year to cross each light-year. The clock keeps running for people at home while Lumen waits for another look.',
    'Compare each send date with the date Earth receives it. Extra observations may weaken a claim.',
  ],
  atlas: [
    'What did we really see?',
    'A reconstruction pictures one possibility. Its landscapes and colours are imagined.',
    'Open the observations to see what was actually sampled. Water in the air does not establish an ocean.',
  ],
} as const
export type Topic = keyof typeof topics
export const HelpContext = createContext<{ explain: (topic?: Topic) => void }>({
  explain: () => {},
})

export function Help({ topic }: { topic: Topic }) {
  const { explain } = useContext(HelpContext)
  const key = 'seen.' + topic
  const [offered, setOffered] = useState(() => !preference(key) && !preference('skip'))
  useEffect(() => {
    const seen = () => {
      remember(key, 'yes')
      setOffered(false)
    }
    const handle = (event: Event) => {
      const el = event.target as HTMLElement | null
      if (!el?.closest('.help') && el?.closest('button,input,select,a')) seen()
    }
    document.addEventListener('click', handle, true)
    return () => {
      document.removeEventListener('click', handle, true)
      remember(key, 'yes')
    }
  }, [key])
  return (
    <div className="help">
      {offered ? (
        <>
          <button
            onClick={() => {
              remember(key, 'yes')
              setOffered(false)
              explain(topic)
            }}
          >
            Show me
          </button>
          <span aria-hidden="true">·</span>
          <button
            onClick={() => {
              remember(key, 'yes')
              setOffered(false)
            }}
          >
            Try it myself
          </button>
        </>
      ) : null}
      <button
        className="explain"
        aria-label="Explain this"
        title="Explain this (?)"
        onClick={() => {
          remember(key, 'yes')
          setOffered(false)
          explain(topic)
        }}
      >
        ?
      </button>
    </div>
  )
}

export function Guide({ initial }: { initial?: Topic }) {
  const [topic, setTopic] = useState(initial)
  return topic ? (
    <article className="stack">
      <button className="text" onClick={() => setTopic(undefined)}>
        ‹ Field guide
      </button>
      <h2>{topics[topic][0]}</h2>
      <p>{topics[topic][1]}</p>
      <p>{topics[topic][2]}</p>
    </article>
  ) : (
    <article className="stack">
      <h2>Field guide</h2>
      {(Object.keys(topics) as Topic[]).map((t) => (
        <button key={t} onClick={() => setTopic(t)}>
          {topics[t][0]}
        </button>
      ))}
    </article>
  )
}
