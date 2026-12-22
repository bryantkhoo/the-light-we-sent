// scripts/offline.ts supplies buildId and the exact list of local, integrity-checked files.
// Store no external URLs, player data, searches, API calls or save exports.
const prefix = 'the-light-we-sent-'
const current = prefix + buildId
const paths = new Set(files.map((entry) => entry.url))
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(current)
      try {
        await cache.addAll(
          files.map(({ url, integrity }) => new Request(url, { integrity, cache: 'reload' })),
        )
      } catch (error) {
        await caches.delete(current)
        throw error
      }
    })(),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // A replacement waits for old tabs to close before retiring that build.
      for (const name of await caches.keys())
        if (name.startsWith(prefix) && name !== current) await caches.delete(name)
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (url.origin !== self.location.origin || request.method !== 'GET') return
  const path = request.mode === 'navigate' && url.pathname === '/' ? '/index.html' : url.pathname
  if (!paths.has(path)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(current)
      const hit = await cache.match(path)
      if (hit) return hit
      const item = files.find((f) => f.url === path)
      const response = await fetch(path, { cache: 'reload', integrity: item.integrity })
      if (response.ok) await cache.put(path, response.clone())
      return response
    })(),
  )
})
