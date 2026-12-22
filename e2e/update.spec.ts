import { expect, test } from '@playwright/test'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { once } from 'node:events'
import { controls, saved } from './actions'
import { gameDir, sampleSave } from './kit'

// Three local static builds. Only the HTML marker and cache identity differ.
// The middle build deliberately fails its HTML integrity check.
test('Update · a broken install and a replacement preserve the pinned report in flight', async ({
  page,
  context,
}) => {
  test.setTimeout(75_000)
  let build = 'old'
  const offline = readFileSync(join(gameDir, 'offline.js'), 'utf-8')
  const index = readFileSync(join(gameDir, 'index.html'), 'utf-8')
  const digest = (body: string) => createHash('sha256').update(body).digest('base64')
  const paths = new Set([...offline.matchAll(/"url": "([^"]+)"/g)].map((m) => m[1]))
  const types: Record<string, string> = {
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.html': 'text/html',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.txt': 'text/plain',
  }
  const host = createServer((req, res) => {
    const path = (req.url?.split('?')[0] || '/').replace(/^\/$/, '/index.html')
    const marked = index.replace('<head>', `<head><meta name="fixture" content="${build}">`)
    const update = offline
      .replace(/const buildId='[^']*'/, `const buildId='${build}'`)
      .replace(digest(index), digest(build === 'broken' ? index : marked))
    if (path !== '/offline.js' && !paths.has(path)) {
      res.writeHead(404)
      res.end()
      return
    }
    res.writeHead(200, {
      'Content-Type': types[extname(path)] ?? 'application/octet-stream',
      'Cache-Control': 'no-cache',
    })
    res.end(
      path === '/offline.js'
        ? update
        : path === '/index.html'
          ? marked
          : readFileSync(join(gameDir, path)),
    )
  })
  host.listen(0, '127.0.0.1')
  await once(host, 'listening')
  const address = host.address()
  if (!address || typeof address === 'string') throw Error('Expected local test origin')
  const url = 'http://127.0.0.1:' + address.port + '/'
  const { hit, main, button } = controls(page)
  const status = page.locator('.game')
  const cachesInUse = () => page.evaluate(() => caches.keys())
  const refresh = () =>
    page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready
      await reg.update()
    })
  const marker = page.locator('meta[name="fixture"]')
  try {
    await page.goto(url)
    await expect(status).toHaveAttribute('data-offline', 'ready', { timeout: 18000 })
    await hit('Settings')
    await page.getByLabel('Import journey').setInputFiles(sampleSave)
    await hit('Import as new journey')
    await expect(main).toContainText('Earliest answer · 2292')
    const before = await saved(page)
    expect(before.release).toBe('practice-1')
    build = 'broken'
    await refresh()
    await expect(status).toHaveAttribute('data-offline', 'unavailable', { timeout: 15000 })
    expect(await cachesInUse()).toEqual(['the-light-we-sent-old'])
    await context.setOffline(true)
    expect((await page.reload())?.fromServiceWorker()).toBe(true)
    await expect(marker).toHaveAttribute('content', 'old')
    await hit('Continue')
    expect(await saved(page)).toEqual(before)
    await context.setOffline(false)
    build = 'new'
    await refresh()
    await expect(status).toHaveAttribute('data-offline', 'waiting', { timeout: 18000 })
    await expect(marker).toHaveAttribute('content', 'old')
    expect((await cachesInUse()).sort()).toEqual(['the-light-we-sent-new', 'the-light-we-sent-old'])
    await page.goto('about:blank')
    await context.setOffline(true)
    expect((await page.goto(url))?.fromServiceWorker()).toBe(true)
    await expect(marker).toHaveAttribute('content', 'new')
    await hit('Continue')
    expect(await cachesInUse()).toEqual(['the-light-we-sent-new'])
    expect(await saved(page)).toEqual(before)
    await hit('Advance to reply')
    await expect(main).toContainText('Received 2292')
    await hit('Mail')
    await expect(button('Amara’s answer')).toHaveCount(1)
  } finally {
    host.close()
    host.closeAllConnections()
  }
})
