import { useEffect, useRef, useState } from 'react'
import { apply, start, type Action, type Campaign } from './engine/campaign'
import { copyCampaign } from './engine/backup'
import { commit, Conflict, load, remember, type Unreadable } from './storage'

export type Act = (action: Action) => void
export type Play = { run: Campaign; act: Act }
type Failure = 'read' | 'write' | 'conflict'
export function useSession() {
  const [run, setRun] = useState<Campaign>()
  const [saves, setSaves] = useState<Campaign[]>([])
  const [unreadable, setUnreadable] = useState<Unreadable[]>([])
  const [loading, setLoading] = useState(true)
  const [dirty, setDirty] = useState(false)
  const [error, setError] = useState<Failure>()
  const [temporary, setTemporary] = useState(false)
  const writing = useRef(false)
  const held = useRef(false)
  const latest = useRef<Campaign | undefined>(undefined)
  const stored = useRef(-1)

  async function read() {
    setLoading(true)
    try {
      const result = await load()
      setSaves(result.saves)
      setUnreadable(result.unreadable)
      setError(undefined)
    } catch {
      setError('read')
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    void read()
  }, [])
  useEffect(() => {
    if (!dirty && !(temporary && saves.length)) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty, temporary, saves.length])

  function rememberSnapshot(snapshot: Campaign) {
    stored.current = snapshot.revision
    if (!temporary) remember('last', snapshot.id)
    setSaves((old) => [snapshot, ...old.filter((s) => s.id !== snapshot.id)])
  }
  async function flush() {
    if (writing.current) return
    writing.current = true
    setDirty(true)
    setError(undefined)
    try {
      while (latest.current && latest.current.revision !== stored.current) {
        const snapshot = latest.current
        if (!temporary) await commit(snapshot, stored.current)
        rememberSnapshot(snapshot)
      }
      held.current = false
      setRun(latest.current)
      setDirty(false)
    } catch (e) {
      setError(e instanceof Conflict ? 'conflict' : 'write')
    } finally {
      writing.current = false
    }
  }
  function queue(next: Campaign, hold: boolean) {
    latest.current = next
    // Keep reversible controls responsive while writing. Time changes, mail and
    // commitments wait for durability, so an aborted Send leaves its draft open.
    held.current = hold
    if (!hold) setRun(next)
    void flush()
  }
  function begin() {
    if (held.current || dirty || loading) return
    stored.current = -1
    queue(
      start(
        crypto.randomUUID(),
        crypto.getRandomValues(new Uint32Array(1))[0],
        new URLSearchParams(location.search).has('practice'),
      ),
      true,
    )
  }
  function resume(save?: Campaign) {
    if (dirty || held.current || loading) return
    stored.current = save?.revision ?? -1
    latest.current = save
    setRun(save)
    if (save && !temporary) remember('last', save.id)
  }
  function act(action: Action) {
    const previous = latest.current
    if (!previous || error || held.current || previous.stage !== run?.stage) return
    const next = apply(previous, action)
    if (next !== previous)
      queue(
        next,
        next.year !== previous.year ||
          ['launch', 'remember', 'record', 'send', 'close'].includes(action.type),
      )
  }
  function copy(save: Campaign) {
    if (writing.current) return
    const next = copyCampaign(save, crypto.randomUUID())
    stored.current = -1
    queue(next, true)
  }
  function inMemory() {
    if (writing.current) return
    setTemporary(true)
    if (latest.current) {
      stored.current = latest.current.revision
      const now = latest.current
      setSaves((old) => [now, ...old.filter((s) => s.id !== now.id)])
      setRun(now)
    }
    setDirty(false)
    held.current = false
    setError(undefined)
  }
  async function openNewer() {
    if (!run || writing.current) return
    setLoading(true)
    try {
      const result = await load()
      setSaves(result.saves)
      setUnreadable(result.unreadable)
      const current = result.saves.find((s) => s.id === run.id)
      stored.current = current?.revision ?? -1
      latest.current = current
      setRun(current)
      setDirty(false)
      held.current = false
      setError(undefined)
    } catch {
      setError('read')
    } finally {
      setLoading(false)
    }
  }
  function retry() {
    if (error === 'read') void read()
    else void flush()
  }
  return {
    run,
    act,
    begin,
    resume,
    loading,
    saves,
    dirty,
    error,
    retry,
    openNewer,
    read,
    unreadable,
    temporary,
    inMemory,
    copy,
  }
}
export type Session = ReturnType<typeof useSession>
