import type { Campaign } from './engine/campaign'
import { same, verifyCampaign } from './engine/backup'

export type Unreadable = { reason: string; raw: unknown }
const store = 'campaigns'
let connection: Promise<IDBDatabase> | undefined
function open() {
  if (!connection) {
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('the-light-we-sent', 1)
      request.onupgradeneeded = () => request.result.createObjectStore(store, { keyPath: 'id' })
      request.onblocked = () => reject(new Error('Close the other game tab and retry.'))
      request.onsuccess = () => {
        const db = request.result
        db.onversionchange = () => {
          db.close()
          connection = undefined
        }
        db.onclose = () => {
          connection = undefined
        }
        resolve(db)
      }
      request.onerror = () => reject(request.error)
    }).catch((error) => {
      connection = undefined
      throw error
    })
  }
  return connection
}
export async function load() {
  const db = await open()
  const all = await new Promise<unknown[]>((resolve, reject) => {
    const req = db.transaction(store).objectStore(store).getAll()
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  const saves: Campaign[] = [],
    unreadable: Unreadable[] = []
  for (const raw of all) {
    try {
      saves.push(verifyCampaign(raw))
    } catch (error) {
      unreadable.push({ reason: (error as Error).message, raw })
    }
  }
  const last = preference('last')
  return { saves: saves.sort((a, b) => Number(b.id === last) - Number(a.id === last)), unreadable }
}

export class Conflict extends Error {}
// One transaction owns the campaign revision and all evidence and mail. A retry of
// a completed action has precisely the same campaign id, revision and snapshot.
export async function commit(run: Campaign, parent: number) {
  const db = await open()
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite', { durability: 'strict' })
    const table = tx.objectStore(store)
    const previous = table.get(run.id)
    previous.onsuccess = () => {
      const value = previous.result
      const expected = parent === -1 ? value === undefined : value?.revision === parent
      if (!expected) {
        if (value?.revision === run.revision && same(value, run)) return
        reject(new Conflict('Another tab has a different revision.'))
        tx.abort()
        return
      }
      try {
        if (value !== undefined) verifyCampaign(value)
        table.put(run)
      } catch (error) {
        reject(error)
        tx.abort()
      }
    }
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error || new Error('Storage unavailable.'))
  })
}

export function preference(key: string, fallback = '') {
  try {
    return localStorage.getItem('tlws.' + key) ?? fallback
  } catch {
    return fallback
  }
}
export function remember(key: string, value: string) {
  try {
    localStorage.setItem('tlws.' + key, value)
  } catch {
    /* Preferences are optional. */
  }
}
