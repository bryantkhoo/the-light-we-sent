import { test, expect } from '@playwright/test'
import { controls, toMap, depart, survey, classify, saved } from './actions'

test('A warm local build can start offline, reload a selected dial, investigate, write, and find its notes and answer offline', async ({
  page,
  context,
  baseURL,
}) => {
  test.setTimeout(100_000)
  const faults: string[] = []
  page.on('pageerror', (err) => faults.push(err.message))
  context.on('request', (r) => {
    if (/^https?:/.test(r.url()) && !r.url().startsWith(baseURL! + '/')) faults.push(r.url())
  })
  const { hit, main, modal, key } = controls(page)
  await page.goto('/')
  await expect(page.locator('.game')).toHaveAttribute('data-offline', 'ready', { timeout: 18000 })
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await hit('Settings')
  await expect(modal).toContainText('Ready offline')
  await hit('Close')
  const cache = await page.evaluate(async () => {
    const [key] = await caches.keys()
    return (await (await caches.open(key)).keys()).map((req) => new URL(req.url).pathname)
  })
  for (const path of [
    '/index.html',
    '/credits.txt',
    '/art/whale.png',
    '/art/return.png',
    '/art/harbour.png',
    '/art/earth.png',
    '/art/venus.png',
    '/art/first-light.png',
  ])
    expect(cache).toContain(path)
  expect(cache.some((p) => p.includes('terrain.worker'))).toBeTruthy()
  expect(cache.some((p) => p.includes('star-catalogue'))).toBeTruthy()
  await context.setOffline(true)
  const offlineLoad = async () => {
    const response = await page.reload()
    expect(response?.fromServiceWorker()).toBeTruthy()
    await hit('Continue')
  }
  const first = await page.reload()
  expect(first?.fromServiceWorker()).toBeTruthy()
  await hit('Settings')
  await modal.getByText('Credits and data').click()
  const newTab = context.waitForEvent('page')
  await modal.getByRole('link', { name: /Full credits/ }).click()
  const notices = await newTab
  await expect(notices.locator('body')).toContainText('CC BY-NC 3.0 IGO')
  await expect(notices.locator('body')).toContainText('Kepler KIC 11446443')
  await expect(notices.locator('body')).toContainText('SIL OPEN FONT LICENSE')
  await notices.close()
  await hit('Close')
  await toMap(page)
  await depart(page, 'Proxima Cen b')
  await hit('Wait for signal')
  await hit('Open letter')
  await expect(main.locator('img')).toHaveJSProperty('complete', true)
  await hit(/I would like to thank/)
  await hit('Day 9, 0.99')
  await expect.poll(async () => (await saved(page)).dial.marked).toEqual([9])
  await offlineLoad()
  await expect(controls(page).button('Day 9, 0.99')).toHaveAttribute('aria-pressed', 'true')
  await hit('Day 9, 0.99')
  await survey(page)
  await classify(page, 'near')
  await hit('Guide')
  await page.getByRole('searchbox').fill('dip')
  await hit('Why does a star dim?')
  await hit('Pin entry')
  await hit('Notes')
  await page.getByLabel('Private note').fill('Look again for B.')
  await hit('Save note')
  await key('Escape')
  await hit('Compare delivery dates')
  await hit('Write now')
  await hit('Review letter')
  await hit(/Send to Earth/)
  await expect(main).toContainText('On the way home')
  await offlineLoad()
  await hit('Advance to reply')
  await hit('Place both drawings together')
  await expect(main.locator('img')).toHaveCount(2)
  await expect
    .poll(async () =>
      main
        .locator('img')
        .evaluateAll((images) => images.every((i) => (i as HTMLImageElement).naturalWidth > 0)),
    )
    .toBe(true)
  await hit('Close letter')
  await expect(main).toContainText('There are two')
  await offlineLoad()
  await hit('Guide')
  await hit('Notes')
  await expect(modal).toContainText('Look again for B.')
  await expect(modal).toContainText('Why does a star dim?')
  await key('Escape')
  const end = await saved(page)
  expect(end.observations).toHaveLength(1)
  expect(end.keepsakes).toEqual(['drawing', 'reply-drawing'])
  expect(faults).toEqual([])
})
test.describe('Recoverable missing local files', () => {
  test.use({ serviceWorkers: 'block' })
  test('Retry an unavailable illustration without discarding the drawing or clock', async ({
    page,
  }) => {
    const { hit, main } = controls(page)
    await page.route('**/art/whale.png', (route) => route.abort(), { times: 1 })
    await page.goto('/?practice')
    await hit('Begin')
    await hit('Open letter')
    await expect(main).toContainText('Illustration unavailable')
    await expect(main).toContainText('blue crayon whale')
    const before = await saved(page)
    await hit('Retry illustration')
    await expect(main.getByAltText(/crayon whale/)).toBeVisible()
    await expect
      .poll(async () => main.locator('img').evaluate((el: HTMLImageElement) => el.naturalWidth))
      .toBeGreaterThan(0)
    expect(await saved(page)).toEqual(before)
    expect(before.keepsakes).toEqual(['drawing'])
  })
  test('A missing catalogue leaves retry instructions and a recoverable save', async ({ page }) => {
    const { hit, main } = controls(page)
    await page.goto('/')
    await hit('Begin')
    await expect(main).toContainText('Lumen, tell me')
    const savedBefore = await saved(page)
    const catalogue = '**/assets/star-catalogue-*.js'
    await page.route(catalogue, (route) => route.abort())
    await page.reload()
    await expect(page.getByText(/a local file may be missing/)).toBeVisible()
    await page.unroute(catalogue)
    await page.getByRole('link', { name: 'try again' }).click()
    await hit('Continue')
    await expect(main).toContainText('Lumen, tell me')
    expect(await saved(page)).toEqual(savedBefore)
  })
})

test('A failed cache install discards the partial copy. Retry after restoring the file works', async ({
  page,
  context,
}) => {
  const { hit, modal } = controls(page)
  const missing = '**/art/return.png'
  await context.route(missing, (route) => route.abort())
  await page.goto('/')
  await hit('Settings')
  await expect(modal).toContainText('Offline copy unavailable', { timeout: 18000 })
  expect(await page.evaluate(() => caches.keys())).toEqual([])
  await context.unroute(missing)
  await hit('Retry offline copy')
  await expect(modal).toContainText('Ready offline', { timeout: 18000 })
  await hit('Close')
  await context.setOffline(true)
  const first = await page.reload()
  expect(first?.fromServiceWorker()).toBeTruthy()
  await hit('Begin')
  await expect(page.getByRole('main')).toContainText('Lumen, tell me')
})
