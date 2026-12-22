import { createRoot } from 'react-dom/client'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import { prepare } from './art/surface'
import { Survey } from './ui/Survey'
import { WorldView } from './ui/WorldView'
import { MapView, Cruise, Arrival } from './ui/Navigation'
import { Sources } from './ui/Sources'
import { Home } from './ui/Home'
import { planetFor } from './data/catalogue'
import { Sky } from './art/Sky'
import { Covered } from './ui/Covered'
import { Still } from './art/Motion'
import { Highlights } from './art/Highlights'
import { Picture } from './art/Picture'
import { Title } from './art/Title'
import { chime, enableSound, mixLevel, setCue, silenceHidden, type Channel } from './art/score'
import { cues, cueFor } from './art/music'
import { date } from './engine/clock'
import type { Campaign } from './engine/campaign'
import { Offline, useOffline } from './ui/Offline'
import { Credits } from './ui/Credits'
import { useSession } from './session'
import { preference, remember } from './storage'
import { Icon } from './ui/Icon'
import { stageNames } from './ui/stages'
import { Library, Recovery } from './ui/Backups'
import { Guide } from './ui/Guide'
import { HelpContext, Learning, OpenGuide } from './ui/Help'
import type { Topic } from './data/topics'
import { KeplerLab } from './ui/KeplerLab'
import { Curve } from './ui/Curve'
import { Decision } from './ui/Decision'
import { Spectrum } from './ui/Spectrum'
import { Compose, Ending, Inbox, Letter, Reply, ReturnSignal } from './ui/Mail'
import { Opening } from './ui/Opening'
import './style.css'
import './opening.css'
import './navigation.css'
import './worlds.css'
import './correspondence.css'
import './years.css'
import './guide.css'
import './backups.css'
import './responsive.css'

type Overlay = { id: 'settings' | 'atlas' | 'mail' | 'sources' | 'home' }
function Modal({
  label,
  close,
  children,
}: {
  label: string
  close?: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    el.showModal()
    el.querySelector<HTMLElement>('[data-dialog-focus]')?.focus({ preventScroll: true })
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault()
        close?.()
      }}
    >
      <div className="row spread dialogheader">
        <small className="eyebrow">Lumen · {label}</small>
        {close && (
          <button aria-label="Close" onClick={close}>
            <Icon name="close" />
          </button>
        )}
      </div>
      <div className="dialogbody">{children}</div>
    </dialog>
  )
}
function localTopic(stage?: Campaign['stage']): Topic {
  switch (stage) {
    case 'map':
      return 'map'
    case 'wake':
    case 'home':
    case 'earth':
      return 'earth'
    case 'venus':
    case 'calibrate':
    case 'unlock':
      return 'venus'
    case 'kepler':
      return 'period'
    case 'curve':
      return 'curve'
    case 'spectrum':
    case 'review':
      return 'spectrum'
    case 'decide':
    case 'compose':
      return 'reply'
    case 'discovery':
    case 'atlas':
      return 'atlas'
    default:
      return 'signal'
  }
}

function readLevel(channel: Channel, fallback: number) {
  const saved = Number(preference(channel, String(fallback)))
  return Number.isInteger(saved) && saved >= 0 && saved <= 100 ? saved : fallback
}
function Game() {
  const session = useSession()
  const offline = useOffline()
  const { run, act, begin, resume, loading, saves, dirty, error } = session
  const leave = () => {
    setGuide(undefined)
    setOverlay(undefined)
  }
  const [overlay, setOverlay] = useState<Overlay>()
  const [sound, setSound] = useState(false)
  const [mix, setMix] = useState(() => ({
    music: readLevel('music', 75),
    effects: readLevel('effects', 85),
  }))
  const [hidden, setHidden] = useState(document.hidden)
  useEffect(() => {
    mixLevel('music', mix.music)
    mixLevel('effects', mix.effects)
  }, [mix])
  useEffect(() => {
    function visibility() {
      silenceHidden(document.hidden)
      setHidden(document.hidden)
    }
    visibility()
    document.addEventListener('visibilitychange', visibility)
    return () => document.removeEventListener('visibilitychange', visibility)
  }, [])
  const [noAudio, setNoAudio] = useState(typeof AudioContext !== 'function')
  const [shortcuts, setShortcuts] = useState(() => preference('keys') !== 'off')
  const [stillChoice, setStill] = useState(() => preference('still') === 'yes')
  const [deviceStill, setDeviceStill] = useState(
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)')
    const changed = () => setDeviceStill(query.matches)
    query.addEventListener('change', changed)
    return () => query.removeEventListener('change', changed)
  }, [])
  const still = deviceStill || stillChoice
  const [full, setFull] = useState(!!document.fullscreenElement)
  const stage = run?.stage
  useEffect(() => {
    if (run?.model) void prepare(run.model)
  }, [run?.model])
  const tool = stage === 'kepler' || stage === 'curve' || stage === 'spectrum' || stage === 'review'
  const play = run ? { run, act } : null
  const p = run && planetFor(run.target)
  const [guide, setGuide] = useState<{ topic?: Topic; demo?: boolean }>()
  const [enabled, setEnabled] = useState(() => !preference('skip'))
  const [reset, resetOffers] = useState(0)
  const offers = (on: boolean) => {
    setEnabled(on)
    remember('skip', on ? '' : 'yes')
  }
  const explain = (topic?: Topic, demo?: boolean) => setGuide({ topic, demo })
  const home = () => setOverlay({ id: 'home' })
  const sources = () => {
    act({ type: 'inspect' })
    setOverlay({ id: 'sources' })
  }
  const settings = () => setOverlay({ id: 'settings' })
  const toggleFull = () => {
    void (full ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(
      () => setOverlay({ id: 'settings' }),
    )
  }
  const atlas = () => setOverlay({ id: 'atlas' })
  const exit = () => {
    if (!dirty) {
      setOverlay(undefined)
      resume()
    }
  }
  function audio() {
    setSound(!sound)
    enableSound(!sound, () => {
      setSound(false)
      setNoAudio(true)
    })
  }
  useLayoutEffect(() => {
    if (loading) return
    const main = document.querySelector<HTMLElement>('main')!
    main.scrollTop = 0
    const next = main.querySelector<HTMLElement>(stage ? '[data-first]' : '.begin button')
    // At high zoom, keep the start of the scene visible and Tab to the action.
    const box = next?.getBoundingClientRect()
    const viewport = main.getBoundingClientRect()
    const visible = box && box.bottom <= viewport.bottom && box.top >= viewport.top
    if (!stage) next?.focus()
    else (visible && next ? next : main).focus({ preventScroll: true })
    setCue(cueFor(stage))
    if (stage === 'unlock') chime([66, 69, 74])
    if (stage === 'arrival') chime([81, 78])
    if (stage === 'letter') chime([74, 81])
    if (stage === 'discovery') chime([62, 69, 76])
    if (stage === 'transit') chime([69, 74, 76, 81])
    if (stage === 'coda') chime([81, 76, 74, 69])
  }, [stage, run?.id, loading])
  useLayoutEffect(() => {
    function keys(e: KeyboardEvent) {
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.repeat ||
        guide ||
        error ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement ||
        (e.target instanceof HTMLInputElement && e.target.type !== 'range')
      )
        return
      if (shortcuts && e.key === '?') {
        const visible = document.querySelector(overlay ? 'dialog[open]' : 'main')
        const topic = visible?.querySelector<HTMLElement>('[data-topic]')?.dataset.topic as
          Topic | undefined
        explain(topic ?? (stage && !overlay ? localTopic(stage) : undefined))
        e.preventDefault()
      }
      if (overlay) return
      if (e.key === 'Escape') {
        // Otherwise the browser can dismiss the new settings dialog with this same key.
        if (document.fullscreenElement) return
        e.preventDefault()
        const back = document.querySelector<HTMLButtonElement>('main [data-back]')
        if (back) back.click()
        else if (tool) act({ type: 'shelve' })
        else if (stage === 'compose' || stage === 'calibrate') act({ type: 'back' })
        else settings()
      }
      if (shortcuts && e.key.toLowerCase() === 'e')
        document.querySelector<HTMLButtonElement>('main [data-observe]')?.click()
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
          <button
            className={saves.length ? 'new' : 'action'}
            disabled={loading || dirty}
            onClick={begin}
          >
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
        return <Opening {...play} />
      case 'map':
        return <MapView {...play} sources={sources} />
      case 'cruise':
        return <Cruise {...play} still={still} paused={hidden || !!overlay || !!guide || !!error} />
      case 'orbit':
        return <Survey {...play} />
      case 'arrival':
        return <Arrival {...play} sources={sources} home={home} />
      case 'letter':
        return <Letter {...play} />
      case 'kepler':
        return <KeplerLab {...play} />
      case 'curve':
        return <Curve {...play} />
      case 'spectrum':
      case 'review':
        return <Spectrum {...play} />
      case 'discovery':
        return <WorldView {...play} live />
      case 'decide':
        return <Decision {...play} />
      case 'compose':
        return <Compose {...play} />
      case 'transit':
        return <ReturnSignal {...play} />
      case 'coda':
        return <Reply {...play} muted={!sound} audio={noAudio ? undefined : audio} />
      case 'atlas':
        return <Ending {...play} open={atlas} exit={exit} muted={!sound} />
    }
  }

  return (
    <Still.Provider value={still}>
      <HelpContext.Provider value={{ explain, enabled, shortcuts, reset, active: guide?.topic }}>
        <div
          data-stage={stage ?? 'title'}
          data-obscured={!!overlay || !!guide || !!error || hidden}
          data-offline={offline.status}
          data-shortcuts={shortcuts}
          className={
            'game ' + (still ? 'still ' : '') + (stage ? (tool ? 'analysis' : 'space') : 'landing')
          }
        >
          {!run && (
            <Covered.Provider value={!!overlay || !!guide || !!error || hidden}>
              <Picture id="first-light" cover alt="" />
              <div className="dawn-frame">
                <Highlights scene="dawn" />
              </div>
            </Covered.Provider>
          )}
          {(!stage ||
            tool ||
            ['letter', 'decide', 'compose', 'transit', 'coda', 'atlas'].includes(stage) ||
            !p) && (
            <Sky
              quiet={!stage || tool}
              seed={p?.route === 'near' ? 1 : p?.route === 'far' ? 2 : 0}
            />
          )}
          <header className="bar">
            {run ? (
              <div className="chronometer">
                <span className="lamp" />{' '}
                {stage === 'cruise' ? (
                  'Cruising'
                ) : (
                  <>
                    {date(run.year)} <span>Earth year</span>
                  </>
                )}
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
              {!noAudio && (
                <button
                  aria-label={sound ? 'Mute' : 'Enable sound'}
                  title={sound ? 'Mute' : 'Enable sound'}
                  onClick={audio}
                >
                  <Icon name={sound ? 'audio' : 'muted'} />
                  {!run && <span className="audio-label">{sound ? 'Mute' : 'Enable sound'}</span>}
                </button>
              )}
              <button aria-label="Settings" title="Settings" onClick={settings}>
                <Icon name="settings" />
              </button>
              {document.fullscreenEnabled && (
                <button
                  aria-label={full ? 'Exit fullscreen' : 'Fullscreen'}
                  title={full ? 'Exit fullscreen' : 'Fullscreen'}
                  className="wide-fullscreen"
                  onClick={toggleFull}
                >
                  <Icon name="screen" />
                </button>
              )}
            </nav>
          </header>
          <main tabIndex={-1} aria-label={stage ? 'First Light · ' + stageNames[stage] : 'Title'}>
            <div key={run ? run.id + '-' + stage : 'title'} className="scene">
              <Covered.Provider value={hidden || !!overlay || !!guide || !!error}>
                {showScreen()}
              </Covered.Provider>
            </div>
          </main>
          {session.temporary && (
            <div className="temporary">Temporary session · Export your journey in Settings</div>
          )}
          {!run && session.unreadable.length > 0 && (
            <button className="temporary" onClick={settings}>
              A saved journey needs attention · Open settings
            </button>
          )}
          {overlay && (
            <Modal label={overlay.id} close={() => setOverlay(undefined)}>
              {overlay.id === 'settings' && (
                <div className="stack settings-list">
                  <h2>Settings</h2>
                  <button
                    disabled={deviceStill}
                    aria-pressed={still}
                    onClick={() => {
                      remember('still', still ? '' : 'yes')
                      setStill(!still)
                    }}
                  >
                    Reduced motion · {deviceStill ? 'On (device)' : still ? 'On' : 'Off'}
                  </button>
                  {noAudio ? (
                    <small>Audio unavailable · captions on</small>
                  ) : (
                    <div className="audio-mix">
                      <div className="row spread">
                        <button aria-pressed={sound} onClick={audio}>
                          Sound · {sound ? 'On' : 'Off'}
                        </button>
                        {sound && mix.music > 0 && <small>♫ {cues[cueFor(stage)].name}</small>}
                      </div>
                      {(['music', 'effects'] as const).map((key) => (
                        <label key={key}>
                          <span>{key === 'music' ? 'Music' : 'Effects & waves'}</span>
                          <input
                            type="range"
                            min="0"
                            max="100"
                            value={mix[key]}
                            aria-valuetext={mix[key] + '%'}
                            onChange={(e) => {
                              const value = e.target.valueAsNumber
                              remember(key, String(value))
                              setMix((previous) => ({ ...previous, [key]: value }))
                            }}
                          />
                          <span aria-hidden="true">{mix[key]}%</span>
                        </label>
                      ))}
                    </div>
                  )}
                  <button
                    aria-pressed={shortcuts}
                    onClick={() => {
                      remember('keys', shortcuts ? 'off' : 'on')
                      setShortcuts(!shortcuts)
                    }}
                  >
                    Single-key shortcuts · {shortcuts ? 'On' : 'Off'}
                  </button>
                  <Learning
                    toggle={() => offers(!enabled)}
                    reset={() => {
                      offers(true)
                      resetOffers((n) => n + 1)
                    }}
                  />
                  {document.fullscreenEnabled && (
                    <button className="small-fullscreen" onClick={toggleFull}>
                      <Icon name="screen" />
                      {full ? 'Exit fullscreen' : 'Fullscreen'}
                    </button>
                  )}
                  <OpenGuide />
                  {run && (
                    <button className="action" disabled={dirty} onClick={exit}>
                      Save and exit
                    </button>
                  )}
                  <Library session={session} close={leave} />
                  <Offline {...offline} />
                  <Credits />
                </div>
              )}
              {p && overlay.id === 'sources' && <Sources planet={p} />}
              {p && run && overlay.id === 'home' && <Home planet={p} year={run.year} />}
              {run && (overlay.id === 'atlas' || overlay.id === 'mail') && (
                <Covered.Provider value={hidden || !!guide || !!error}>
                  <Inbox
                    act={act}
                    audio={noAudio ? undefined : audio}
                    atlas={overlay.id === 'atlas'}
                    run={run}
                    muted={!sound}
                  />
                </Covered.Provider>
              )}
            </Modal>
          )}
          {guide && (
            <Modal label="Guide" close={() => setGuide(undefined)}>
              <Guide
                run={run}
                act={act}
                initial={guide.topic}
                demo={guide.demo}
                close={() => setGuide(undefined)}
              />
            </Modal>
          )}
          {error && (
            <Modal label="Local storage">
              <Recovery session={session} leave={leave} />
            </Modal>
          )}
        </div>
      </HelpContext.Provider>
    </Still.Provider>
  )
}
createRoot(document.getElementById('root')!).render(<Game />)
