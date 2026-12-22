import { test, expect, type Page } from '@playwright/test'
import { controls, saved, classify } from './actions'

async function openRecording(page: Page, late: boolean) {
  const { hit } = controls(page)
  await page.goto('/?practice')
  if (late) {
    await hit('Settings')
    await page.getByLabel('Import journey').setInputFiles('docs/examples/meridian.json')
    await hit('Import as new journey')
  } else {
    await hit('Begin')
    await hit('Open letter')
    await hit(/What does/)
    await hit('Day 1, 0.99')
    await hit('Day 5, 0.99')
    await hit(/Try spacing/)
    await hit(/Record candidate/)
    await classify(page, 'middle')
    await hit('Write now')
    await hit('Review letter')
    await hit('Send to Earth · 2272')
  }
  await hit('Advance to reply')
}

for (const late of [false, true]) {
  test(
    'Harbour · real Web Audio, captions, mute, cover and replay · ' + (late ? 'timber' : 'iron'),
    async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      const { hit, key, button, main, modal } = controls(page)
      // Listen for actual buffer starts and endings without replacing the Web Audio engine.
      await page.addInitScript(() => {
        const start = AudioBufferSourceNode.prototype.start
        AudioBufferSourceNode.prototype.start = function (when, offset, duration) {
          const body = document.body.dataset
          body.started = String(Number(body.started || 0) + 1)
          body.seconds = String(this.buffer?.duration)
          body.offset = String(offset)
          this.addEventListener('ended', () => {
            body.ended = String(Number(body.ended || 0) + 1)
            body.state = this.context.state
          })
          start.call(this, when, offset, duration)
        }
      })
      await openRecording(page, late)
      const before = await saved(page)
      const body = page.locator('body')
      await hit('Play captions')
      await expect(main.locator('.caption')).toContainText(late ? 'No ring' : 'Metal rings')
      await expect(body).not.toHaveAttribute('data-started', /.+/)
      await hit('Enable audio')
      await expect(body).toHaveAttribute('data-started', '1')
      await expect(body).toHaveAttribute('data-seconds', '13')
      expect(Number(await body.getAttribute('data-offset'))).toBeGreaterThan(1)
      await hit('Mute audio')
      await expect(body).toHaveAttribute('data-ended', '1')
      await expect(body).toHaveAttribute('data-state', 'running')
      await hit('Enable audio')
      await expect(body).toHaveAttribute('data-started', '2')
      await hit('Listen over the planet')
      await expect(button('Stop waves')).toBeVisible()
      await hit('Guide')
      await expect(body).toHaveAttribute('data-ended', '2')
      await key('Escape')
      await expect(button('Replay waves')).toBeVisible()
      await key('Escape')
      await expect(button('Listen over the planet')).toBeVisible()
      await hit('Mail')
      await hit('Amara’s answer')
      await hit('Play waves')
      await expect(modal.locator('.caption')).toContainText(late ? 'No ring' : 'Metal rings')
      await expect(modal.locator('.caption')).toContainText('A wave breaks')
      if (late) {
        await expect(modal.getByRole('button', { name: 'Replay waves' })).toBeVisible({
          timeout: 16000,
        })
        await expect(modal.locator('.caption')).toContainText('Two waves break')
      }
      await hit('Close')
      await expect(body).toHaveAttribute('data-ended', '3')
      await hit('Replay waves')
      await expect(body).toHaveAttribute('data-started', '4')
      await hit('Stop waves')
      await expect(body).toHaveAttribute('data-ended', '4')
      await hit('Mute')
      expect(await saved(page)).toEqual(before)
      expect(errors).toEqual([])
    },
  )
}
test('Harbour · caption-only fallback without Web Audio', async ({ page }) => {
  const { hit, button, main, modal } = controls(page)
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, 'AudioContext')
  })
  await openRecording(page, true)
  await expect(button('Enable audio')).toHaveCount(0)
  await expect(main).toContainText('Wind brushes')
  await hit('Play captions')
  await expect(main.locator('.caption')).toContainText('No ring')
  await hit('Settings')
  await expect(modal).toContainText('Audio unavailable')
})
