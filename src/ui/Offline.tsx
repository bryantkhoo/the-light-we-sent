import { useEffect, useState } from 'react'
type Status = 'local' | 'installing' | 'ready' | 'waiting' | 'unavailable'
const text: Record<Status, string> = {
  local: 'Local development · keep this server running.',
  installing: 'Preparing the offline copy…',
  ready: 'Ready offline · all game files stored on this device.',
  waiting: 'Offline update ready · close game tabs to switch builds.',
  unavailable: 'Offline copy unavailable. Keep the local server running.',
}
export function useOffline() {
  const [status, set] = useState<Status>(import.meta.env.DEV ? 'local' : 'installing')
  const [attempt, again] = useState(0)
  useEffect(() => {
    if (import.meta.env.DEV) return
    if (!navigator.serviceWorker) {
      set('unavailable')
      return
    }
    let closed = false
    const change = (state: Status) => {
      if (!closed) set(state)
    }
    change('installing')
    const activated = () => {
      if (navigator.serviceWorker.controller) change('ready')
    }
    navigator.serviceWorker.addEventListener('controllerchange', activated)
    navigator.serviceWorker
      .register('/offline.js', { updateViaCache: 'none' })
      .then((reg) => {
        const watch = () => {
          const installing = reg.installing
          if (installing) {
            const check = () => {
              if (installing.state === 'activated') change('ready')
              else if (installing.state === 'installed' && reg.active) change('waiting')
              else if (installing.state === 'redundant') change('unavailable')
            }
            installing.addEventListener('statechange', check)
            check()
          } else if (reg.waiting && reg.active) change('waiting')
          else if (reg.active) change('ready')
          else change('unavailable')
        }
        reg.onupdatefound = watch
        watch()
      })
      .catch(() => change('unavailable'))
    return () => {
      closed = true
      navigator.serviceWorker.removeEventListener('controllerchange', activated)
    }
  }, [attempt])
  return { status, retry: () => again((k) => k + 1) }
}
export function Offline({ status, retry }: ReturnType<typeof useOffline>) {
  return (
    <div className="offline">
      <small role="status">{text[status]}</small>
      {status === 'unavailable' && <button onClick={retry}>Retry offline copy</button>}
    </div>
  )
}
