import type { Campaign } from './engine/campaign'

const store = 'campaigns'
let connection: Promise<IDBDatabase> | undefined
function open() {
  if (!connection)
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('the-light-we-sent', 1)
      request.onupgradeneeded = () => request.result.createObjectStore(store, { keyPath: 'id' })
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => {
        connection = undefined
        reject(request.error)
      }
    })
  return connection
}
export async function load(): Promise<Campaign[]> {
  const db = await open()
  return new Promise((resolve, reject) => {
    const req = db.transaction(store).objectStore(store).getAll()
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}
// The stage, send, attachment ids, evidence and receipt travel in a single transaction.
export async function commit(run: Campaign, parent: number) {
  const db = await open()
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite')
    const table = tx.objectStore(store)
    const previous = table.get(run.id)
    previous.onsuccess = () => {
      if ((previous.result?.revision ?? -1) !== parent) {
        if (
          previous.result?.revision === run.revision &&
          JSON.stringify(previous.result) === JSON.stringify(run)
        )
          return
        reject(new Error('A newer save exists in another tab.'))
        tx.abort()
        return
      }
      table.put(run)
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
