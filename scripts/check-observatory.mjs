// Optional acceptance check for a locally exported survey. Requires no serving API.
import { strict as assert } from 'node:assert'
import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createServer } from 'node:http'
import { chromium } from 'playwright'

const [file, review] = process.argv.slice(2)
if (!file) throw new Error('Pass the path to a generated observatory.html survey file')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
const documentBytes = await readFile(file)
const server = createServer((req, res) => {
  if (req.url !== '/') return res.writeHead(404).end()
  res.writeHead(200, { 'Content-Type': 'text/html; charset=UTF-8' }).end(documentBytes)
})
await new Promise((done) => server.listen(0, '127.0.0.1', done))
const host = 'http://127.0.0.1:' + server.address().port + '/'
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 900 },
      reducedMotion: 'reduce',
      hasTouch: width === 390,
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('request', (r) => {
      if (r.url() !== host) errors.push('Unexpected request ' + r.url())
    })
    page.setDefaultTimeout(18000)
    await page.goto(host)
    await page.context().setOffline(true)
    const h = page.getByRole('heading', { level: 1 })
    const title = async (value) => {
      await page.getByRole('heading', { level: 2, name: value, exact: true }).waitFor()
    }
    const click = async (name) =>
      page
        .getByRole('button', { name, exact: typeof name === 'string' })
        .first()
        .click()
    const next = async (name) => {
      await page.getByRole('link', { name, exact: true }).click()
      await page.waitForTimeout(135)
    }
    const save = async (name) => {
      assert.deepEqual(errors, [])
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        ),
        true,
        name + ' width',
      )
      if (review) {
        await mkdir(review, { recursive: true })
        await page.screenshot({ path: join(review, width + '-' + name + '.png'), fullPage: true })
      }
    }
    assert.equal(await h.textContent(), 'Same size, different mass')
    await save('worlds')
    await click('Include estimates')
    await page.getByRole('searchbox').fill('Ross 128 b')
    await click(/Ross 128 b/)
    await title('Ross 128 b')
    await next('Locate its star →')
    await title('Ross 128')
    await save('sky')
    await page.getByRole('searchbox').fill('5853498713190525696')
    await click(/Proxima Cen/)
    await title('Proxima Cen')
    await next('Light curves')
    const before = await page.getByRole('slider').inputValue()
    await click('Next dip')
    assert.notEqual(await page.getByRole('slider').inputValue(), before)
    await save('curve')
    await click('TIC 25155310')
    await click('Close up')
    await page.getByRole('slider').press('ArrowRight')
    await title('TIC 25155310')
    await save('tess')
    await next('Letters')
    await click('Ross 128 b')
    const received = await page.locator('#facts').textContent()
    await click('Wait 8 years')
    assert.notEqual(await page.locator('#facts').textContent(), received)
    await page.getByRole('slider').press('End')
    await save('letters')
    await next('Sources')
    await click(/tess-pi-men/)
    await save('sources')
    await page.close()
    console.log(width + ' · Five offline instruments and source links verified')
  }
} finally {
  server.close()
  await browser.close()
}
