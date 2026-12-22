// Exercise a generated offline comparison or its split version on a loopback server.
import { readFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'
import { strict as assert } from 'node:assert'
const [source] = process.argv.slice(2)
if (!source) throw new Error('Pass a generated comparison file or loopback preview URL')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
try {
  const errors = []
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('pageerror', (error) => errors.push(error.message))
  page.setDefaultTimeout(12000)
  if (source.startsWith('http://127.0.0.1:')) {
    const prefix = new URL(source)
    assert.equal(prefix.hostname, '127.0.0.1')
    page.on('request', (req) => {
      if (!req.url().startsWith(prefix.href)) errors.push(req.url().slice(0, 100))
    })
    await page.goto(source)
  } else {
    await page.context().setOffline(true)
    page.on('request', (req) => errors.push(req.url().slice(0, 100)))
    await page.setContent(await readFile(source, 'utf8'))
  }
  const menu = page.locator('#scene')
  const slider = page.locator('#divide')
  const shots = page.locator('#stage img:visible')
  const inspect = async (n) => {
    await shots.first().waitFor()
    assert.equal(await shots.count(), n)
    for (const current of await shots.all()) {
      await current.evaluate(async (img) => {
        await img.decode()
      })
      assert.deepEqual(
        await current.evaluate((img) => [img.naturalWidth, img.naturalHeight]),
        [1440, 810],
      )
    }
  }
  await inspect(1)

  const title = page.locator('#caption')
  await page.locator('#back').click()
  await inspect(1)
  assert.match(await title.textContent(), /47/)
  await page.locator('#next').click()
  await inspect(1)
  assert.match(await title.textContent(), /music|score/)
  const click = async (x) => page.locator('[data-mode=' + x + ']').click()
  await click('before')
  await inspect(1)
  await click('split')
  const box = await slider.boundingBox()
  assert.ok(box)
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.73, box.y + box.height / 2, { steps: 8 })
  await page.mouse.up()
  const val = Number(await slider.inputValue())
  assert.ok(val >= 72 && val <= 75)
  await slider.press('ArrowLeft')
  assert.equal(Number(await slider.inputValue()), val - 1)
  await slider.press('Home')
  assert.equal(await slider.inputValue(), '0')
  await slider.press('End')
  assert.equal(await slider.inputValue(), '100')
  await slider.fill('42')
  let count = 0
  for (let i = 0; i < 17; i++) {
    await menu.selectOption(String(i))
    const isPair = await slider.isVisible()
    if (isPair) count++
    await inspect(isPair ? 2 : 1)
  }
  assert.equal(count, 13)
  assert.equal(await menu.locator('option').count(), 17)
  await menu.selectOption('5')
  await click('both')
  await inspect(2)

  for (const [width, height] of [
    [1920, 1080],
    [1440, 810],
    [1366, 768],
    [1280, 720],
    [1024, 768],
    [932, 725],
    [900, 1020],
    [720, 410],
    [412, 720],
    [390, 844],
    [360, 740],
    [320, 620],
  ]) {
    await page.setViewportSize({ width, height })
    for (const view of ['both', 'after', 'before', 'split']) {
      await click(view)
      const size = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.scrollHeight,
      ])
      assert.ok(size[0] <= width, JSON.stringify({ width, view, size }))
      if (width >= 1000) assert.ok(size[1] <= height, JSON.stringify({ width, height, view, size }))
    }
  }
  assert.deepEqual(errors, [])
  console.log(
    '17 decoded scenes, ' + count + ' pairs, pointer, keyboard, all 4 views × 12 widths passed',
    source,
  )
} finally {
  await browser.close()
}
