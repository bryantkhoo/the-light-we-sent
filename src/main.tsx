import { createRoot } from 'react-dom/client'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import { Lumen } from './art/Lumen'
import { Sky } from './art/Sky'
import { Title } from './art/Title'
import { chime, enableSound } from './art/score'
import { date } from './engine/clock'
import type { Campaign } from './engine/campaign'
import { useSession } from './session'
import { preference, remember } from './storage'
import { Icon } from './ui/Icon'
import { Guide, HelpContext, type Topic } from './ui/Guide'
import { Curve } from './ui/Curve'
import { Decision } from './ui/Decision'
import { Spectrum } from './ui/Spectrum'
import { Compose, Ending, Inbox, Letter, Reply, ReturnSignal } from './ui/Mail'
import { Opening } from './ui/Opening'
import './style.css'
import './opening.css'

type Overlay = { id: 'settings' | 'atlas' | 'mail' | 'guide'; topic?: Topic }
function Modal({
  label,
  close,
  children,
}: {
  label: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <div className="row spread dialogheader">
        <small className="eyebrow">Lumen · {label}</small>
        <button aria-label="Close" onClick={close}>
          <Icon name="close" />
        </button>
      </div>
      <div className="dialogbody">{children}</div>
    </dialog>
  )
}
function localTopic(stage?: Campaign['stage']): Topic {
  switch (stage) {
    case 'wake':
    case 'home':
    case 'earth':
      return 'earth'
    case 'venus':
    case 'calibrate':
    case 'unlock':
      return 'venus'
    case 'curve':
      return 'curve'
    case 'spectrum':
    case 'review':
      return 'spectrum'
    case 'decide':
    case 'compose':
      return 'reply'
    case 'atlas':
      return 'atlas'
    default:
      return 'signal'
  }
}

function Game() {
  const { run, act, begin, resume, loading, saves, dirty, error, flush } = useSession()
  const [overlay, setOverlay] = useState<Overlay>()
  const [sound, setSound] = useState(false)
  const [still, setStill] = useState(
    () => preference('still') === 'yes' || matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [full, setFull] = useState(!!document.fullscreenElement)
  const stage = run?.stage
  const tool = stage === 'curve' || stage === 'spectrum' || stage === 'review'
  const play = run ? { run, act } : null
  const explain = (topic?: Topic) => setOverlay({ id: 'guide', topic })
  const settings = () => setOverlay({ id: 'settings' })
  const atlas = () => setOverlay({ id: 'atlas' })
  const exit = () => {
    if (!dirty) {
      setOverlay(undefined)
      resume()
    }
  }
  function audio() {
    enableSound(!sound)
    setSound(!sound)
  }
  useLayoutEffect(() => {
    if (loading) return
    const main = document.querySelector<HTMLElement>('main')!
    main.scrollTop = 0
    if (!stage)
      document.querySelector<HTMLButtonElement>('.begin button')?.focus({ preventScroll: true })
    else (main.querySelector<HTMLElement>('[data-first]') ?? main).focus({ preventScroll: true })
    if (['letter', 'coda', 'spectrum', 'atlas'].includes(stage ?? '')) chime()
  }, [stage, loading])
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.repeat ||
        overlay ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLInputElement
      )
        return
      if (e.key === '?') {
        explain(localTopic(stage))
        e.preventDefault()
      }
      if (e.key === 'Escape') {
        if (stage === 'compose' || stage === 'calibrate') act({ type: 'back' })
        else settings()
      }
      if ((stage === 'home' || stage === 'venus') && e.key.toLowerCase() === 'e')
        document.querySelector<HTMLButtonElement>('[data-observe]')?.click()
      if (stage === 'arrival' && e.key.toLowerCase() === 'e') act({ type: 'open' })
    }
    const changed = () => setFull(!!document.fullscreenElement)
    document.addEventListener('keydown', keys)
    document.addEventListener('fullscreenchange', changed)
    return () => {
      document.removeEventListener('keydown', keys)
      document.removeEventListener('fullscreenchange', changed)
    }
  })
  function showScreen() {
    if (!play || !run)
      return (
        <Title>
          {!loading && saves.length > 0 ? (
            <button className="action" onClick={() => resume(saves[0])}>
              Continue
            </button>
          ) : null}
          <button className={saves.length ? 'new' : 'action'} disabled={loading} onClick={begin}>
            {saves.length ? 'New game' : 'Begin'}
          </button>
        </Title>
      )
    switch (run.stage) {
      case 'wake':
      case 'home':
      case 'earth':
      case 'venus':
      case 'calibrate':
      case 'unlock':
      case 'map':
        return <Opening {...play} />
      case 'arrival':
        return (
          <article className="arrival stack">
            <div className="eyebrow">In orbit · {date(run.target.ly)} light-years from Earth</div>
            <h2>{run.target.name}</h2>
            <Lumen className="float" />
            <p className="thought">I have arrived. There is a drawing in my mail.</p>
            <button className="action" onClick={() => act({ type: 'open' })}>
              <Icon name="mail" /> Open letter
            </button>
          </article>
        )
      case 'letter':
        return <Letter {...play} />
      case 'curve':
        return <Curve {...play} />
      case 'spectrum':
      case 'review':
        return <Spectrum {...play} />
      case 'decide':
        return <Decision {...play} />
      case 'compose':
        return <Compose {...play} />
      case 'transit':
        return <ReturnSignal {...play} />
      case 'coda':
        return <Reply {...play} muted={!sound} />
      case 'atlas':
        return <Ending {...play} open={atlas} exit={exit} />
    }
  }

  return (
    <HelpContext.Provider value={{ explain }}>
      <div
        className={
          'game ' + (still ? 'still ' : '') + (stage ? (tool ? 'analysis' : 'space') : 'landing')
        }
      >
        <Sky quiet={!stage || tool} />
        <header className="bar">
          {run ? (
            <div className="chronometer">
              <span className="lamp" /> {date(run.year)} <span>Earth year</span>
            </div>
          ) : (
            <span />
          )}
          <nav aria-label="Mission controls">
            {run && (
              <>
                <button onClick={atlas} aria-label="Atlas">
                  <Icon name="atlas" />
                  <span>Atlas</span>
                </button>
                <button onClick={() => setOverlay({ id: 'mail' })} aria-label="Mail">
                  <Icon name="mail" />
                  <span>Mail</span>
                </button>
              </>
            )}
            <button onClick={() => explain()}>
              <Icon name="guide" />
              Guide
            </button>
            <button
              aria-label={sound ? 'Mute' : 'Enable sound'}
              title={sound ? 'Mute' : 'Enable sound'}
              onClick={audio}
            >
              <Icon name={sound ? 'audio' : 'muted'} />
            </button>
            <button aria-label="Settings" title="Settings" onClick={settings}>
              <Icon name="settings" />
            </button>
            {document.fullscreenEnabled && (
              <button
                aria-label={full ? 'Exit fullscreen' : 'Fullscreen'}
                title={full ? 'Exit fullscreen' : 'Fullscreen'}
                onClick={() =>
                  full ? document.exitFullscreen() : document.documentElement.requestFullscreen()
                }
              >
                <Icon name="screen" />
              </button>
            )}
          </nav>
        </header>
        <main tabIndex={-1} aria-label={stage ? 'First Light · ' + stage : 'Title'}>
          <div key={stage ?? 'title'} className="scene">
            {showScreen()}
          </div>
        </main>
        {error ? (
          <div className="error" role="alert">
            Unsaved · {error}
            <button onClick={flush}>Retry</button>
          </div>
        ) : null}
        {overlay && (
          <Modal label={overlay.id} close={() => setOverlay(undefined)}>
            {overlay.id === 'settings' && (
              <div className="stack">
                <h2>Settings</h2>
                <button
                  aria-pressed={still}
                  onClick={() => {
                    remember('still', still ? '' : 'yes')
                    setStill(!still)
                  }}
                >
                  Reduced motion · {still ? 'On' : 'Off'}
                </button>
                <button aria-pressed={sound} onClick={audio}>
                  Sound · {sound ? 'On' : 'Off'}
                </button>
                {run && (
                  <button className="action" disabled={dirty} onClick={exit}>
                    Save and exit
                  </button>
                )}
                {saves.length > 0 && (
                  <details>
                    <summary>Saved journeys</summary>
                    {saves.map((s) => (
                      <button
                        key={s.id}
                        disabled={dirty}
                        onClick={() => {
                          resume(s)
                          setOverlay(undefined)
                        }}
                      >
                        {s.target.name} · {date(s.year)} · {s.stage}
                      </button>
                    ))}
                  </details>
                )}
              </div>
            )}
            {overlay.id === 'guide' && <Guide initial={overlay.topic} />}
            {run && (overlay.id === 'atlas' || overlay.id === 'mail') && (
              <Inbox atlas={overlay.id === 'atlas'} run={run} muted={!sound} />
            )}
          </Modal>
        )}
      </div>
    </HelpContext.Provider>
  )
}
createRoot(document.getElementById('root')!).render(<Game />)
