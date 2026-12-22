import { useEffect, useRef, useState } from 'react'
import { apply, start, type Action, type Campaign } from './engine/campaign'
import { commit, load, preference, remember } from './storage'

export type Act = (action: Action) => void
export type Play = { run: Campaign; act: Act }

export function useSession() {
  const [run, setRun] = useState<Campaign>()
  const [saves, setSaves] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(true)
  const [dirty, setDirty] = useState(false)
  const [error, setError] = useState('')
  const latest = useRef<Campaign | undefined>(undefined)
  const savedRevision = useRef(-1)
  const pending = useRef(false)
  useEffect(() => {
    load()
      .then((all) => {
        const last = preference('last')
        setSaves(all.sort((a, b) => Number(b.id === last) - Number(a.id === last)))
      })
      .catch(() => setError('Cannot read local saves.'))
      .finally(() => setLoading(false))
  }, [])
  async function flush() {
    if (pending.current) return
    pending.current = true
    setDirty(true)
    setError('')
    try {
      while (latest.current && latest.current.revision !== savedRevision.current) {
        const snapshot = latest.current
        await commit(snapshot, savedRevision.current)
        savedRevision.current = snapshot.revision
        remember('last', snapshot.id)
        setSaves((old) => [snapshot, ...old.filter((c) => c.id !== snapshot.id)])
      }
      setDirty(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Check browser storage.')
    } finally {
      pending.current = false
    }
  }
  function begin() {
    savedRevision.current = -1
    latest.current = start(
      crypto.randomUUID(),
      crypto.getRandomValues(new Uint32Array(1))[0],
      new URLSearchParams(location.search).has('practice'),
    )
    setRun(latest.current)
    void flush()
  }
  function resume(save?: Campaign) {
    if (dirty) return
    savedRevision.current = save?.revision ?? -1
    latest.current = save
    setRun(save)
    if (save) remember('last', save.id)
  }
  function act(action: Action) {
    const previous = latest.current
    if (!previous || (error && dirty)) return
    const next = apply(previous, action)
    if (previous !== next) {
      latest.current = next
      setRun(next)
      void flush()
    }
  }
  return { run, act, begin, resume, loading, saves, dirty, error, flush }
}
