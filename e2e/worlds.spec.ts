import { test, expect, type Page } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { planets } from '../src/data/catalogue'
import { materials } from '../src/engine/worlds'
import { controls, depart, toMap, saved, survey, classify } from './actions'
import { sampleSave } from './kit'

const review = process.env.REVIEW_DIR
test.use({ reducedMotion: 'reduce', viewport: { width: 1280, height: 720 } })

// Greyscale is for composition review only. It never changes the player's settings.
async function capture(page: Page, name: string) {
  if (!review) return
  const dir = join(review, 'worlds')
  await mkdir(dir, { recursive: true })
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(Array.from(document.images, (i) => i.decode()))
  })
  const shot = async (suffix: string) =>
    page.screenshot({ path: join(dir, name + suffix + '.png'), animations: 'disabled' })
  await shot('')
  const style = await page.addStyleTag({ content: 'html {filter:grayscale(1)}' })
  await shot('-mono')
  await style.evaluate((e) => (e as HTMLStyleElement).remove())
  const { seed, release, angle } = await saved(page)
  await writeFile(join(dir, name + '.json'), JSON.stringify({ seed, release, angle }))
}
for (const p of planets) {
  test('World · drag, repeat, labels and reload · ' + p.name, async ({ page }) => {
    test.setTimeout(80_000)
    const { hit, main, button, key } = controls(page)
    await page.goto('/')
    if (p.route === 'near') {
      await hit('Begin')
      await hit(/Look closer/)
      await capture(page, '01-earth')
      await key('e')
      await hit(/Visit Venus/)
      await capture(page, '02-venus')
      await key('e')
      await hit('Earth')
      await hit('Earth')
      await hit(/Band B,/)
      await hit('Open star map')
    } else await toMap(page)
    await depart(page, p.name)
    if (p.route !== 'far') await hit('Wait for signal')
    await hit('Open letter')
    await hit(/I’d like to thank/)
    await survey(page)
    await classify(page, p.route)
    const globe = main.locator('canvas.globe')
    const slider = main.getByRole('slider', { name: 'Rotate model' })
    const pixels = async () => {
      await expect(globe).toHaveAttribute('data-ready', 'true')
      return globe.evaluate((el: HTMLCanvasElement) => el.toDataURL())
    }
    const first = await pixels()
    const family = (await saved(page)).model!.family
    await expect(globe).toHaveAccessibleName('Reconstruction · ' + materials[family][0])
    await expect(main).toContainText('Ocean unknown')
    await capture(page, '0' + (planets.indexOf(p) + 3) + '-' + p.route)
    const bounds = (await globe.boundingBox())!
    const cy = bounds.y + bounds.height / 2
    await page.mouse.move(bounds.x + 0.55 * bounds.width, cy)
    await page.mouse.down()
    await page.mouse.move(bounds.x + 0.29 * bounds.width, cy, { steps: 8 })
    await page.mouse.up()
    const angle = Number(await slider.inputValue())
    expect(angle).toBeGreaterThan(55)
    expect(angle).toBeLessThan(75)
    const moved = await pixels()
    expect(moved === first).toBe(false)
    await hit('Rotate east')
    await hit('Rotate west')
    await expect(slider).toHaveValue(String(angle))
    expect((await pixels()) === moved).toBe(true)
    await hit('Source record')
    await expect(main).toContainText('Gaia measured')
    await key('Escape')
    await expect(button('Source record')).toBeFocused()
    await hit('Orbit')
    await expect(main).toContainText('Position along orbit unknown')
    await hit('Compare size')
    const radii = await main
      .locator('.comparison circle[fill]:not([fill=none])')
      .evaluateAll((cs) => cs.map((c) => Number(c.getAttribute('r'))))
    expect(radii[1] / radii[0]).toBeCloseTo(p.properties.pl_rade.value!, 5)
    await expect(main.locator('.comparison')).toContainText('Estimated radius')
    for (let i = 0; i < 2; i++) {
      await hit('Point')
      await expect(main).toContainText('unresolved')
      await hit('Evidence')
      await expect(main).toContainText('schematic')
      const frame = await globe.boundingBox()
      await hit('Reconstruction')
      expect((await pixels()) === moved).toBe(true)
      expect(await globe.boundingBox()).toEqual(frame)
      expect(
        await main.locator('canvas.last-layer').evaluate((el) => el.getAnimations().length),
      ).toBe(0)
    }
    await expect.poll(async () => (await saved(page)).angle).toBe(angle)
    const before = await saved(page)
    expect(before.model?.family).toBe(p.material)
    await page.reload()
    await hit('Continue')
    await expect(button('Reconstruction')).toHaveAttribute('aria-pressed', 'true')
    await expect(slider).toHaveValue(String(angle))
    expect((await pixels()) === moved).toBe(true)
    expect(await saved(page)).toEqual(before)
  })
}

test('Atlas · the terrain changes to evidence at the same scale and camera', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const { hit, modal } = controls(page)
  await page.goto('/')
  await hit('Settings')
  await page.getByLabel('Import journey').setInputFiles(sampleSave)
  await hit('Import as new journey')
  await hit('Atlas')
  await hit(/View layers/)
  await hit('Reconstruction')
  const globe = modal.locator('canvas.globe')
  await expect(globe).toHaveAttribute('data-ready', 'true')
  const previous = await globe.boundingBox()
  const duration = await modal
    .getByRole('button', { name: 'Evidence', exact: true })
    .evaluate(async (b: HTMLButtonElement) => {
      b.click()
      await new Promise(requestAnimationFrame)
      const animation = b.closest('dialog')!.querySelector('.last-layer')!.getAnimations()[0]
      return animation?.effect?.getTiming().duration
    })
  expect(duration).toBe(350)
  expect(await globe.boundingBox()).toEqual(previous)
  await hit('Rotate east')
  expect(await modal.locator('.last-layer').evaluate((el) => el.getAnimations().length)).toBe(0)
  await hit('Reconstruction')
  await expect(modal.getByRole('slider', { name: 'Rotate model' })).toHaveValue('15')
})
