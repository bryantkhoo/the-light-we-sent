import { expect, test } from '@playwright/test'
import { resolve } from 'node:path'
import { controls, saved, toMap, depart, survey, classify } from './actions'
import { gameDir, sampleSave } from './kit'

// Optional because a normal checkout ships only the current version. The older
// files must be an actual production build, so each worker checks its own assets.
const previous = process.env.PREVIOUS_DIST
if (previous) {
  test('Upgrade · reopen both pinned journeys offline under a different build', async ({
    page,
    context,
  }) => {
    test.setTimeout(90000)
    const { preview } = await import('vite')
    const serve = (directory: string) =>
      preview({
        configFile: false,
        build: { outDir: resolve(directory) },
        preview: { host: '127.0.0.1', port: 4182, strictPort: true },
      })
    const url = 'http://127.0.0.1:4182/'
    const { hit, main, button, key, modal } = controls(page)
    const installed = () => page.evaluate(() => window.caches.keys())
    const ready = (state: string) =>
      expect(page.locator('.game')).toHaveAttribute('data-offline', state, { timeout: 18000 })
    const openSlot = async (name: RegExp) => {
      await hit('Settings')
      await modal.getByText('Saved journeys (2)').click()
      await hit(name)
    }

    let server = await serve(previous)
    try {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(url)
      await ready('ready')
      const [oldCache] = await installed()
      await toMap(page)
      await depart(page, 'Ross 128 b')
      await hit('Wait for signal')
      await hit('Open letter')
      await hit(/What does/)
      await survey(page)
      await classify(page, 'middle')
      await hit('Compare delivery dates')
      await hit(/Observe again/)
      await hit(/Spend 8/)
      await hit(/Confirm 8/)
      await classify(page, 'middle', true)
      await hit('Rotate east')
      await hit('Write with both readings')
      await hit('Guide')
      await hit('Notes')
      const note = 'The first mark faded. Would a third reading help?'
      await page.getByLabel('Private note').fill(note)
      await hit('Save note')
      await expect(modal).toContainText(note)
      await key('Escape')
      await hit('Attach reconstruction')
      await hit('Review letter')
      await hit(/Send to Earth/)
      await expect(main).toContainText('Earliest answer · 2289.02')
      const ross = await saved(page)
      expect(ross.release).toBe('r001')
      expect(ross.journal?.notes[0].body).toBe(note)
      expect(ross.observations).toHaveLength(2)
      expect(ross.report?.image?.angle).toBe(15)
      expect(ross.reply).toBeUndefined()

      await hit('Settings')
      await page.getByLabel('Import journey').setInputFiles(sampleSave)
      await hit('Import as new journey')
      await expect(main).toContainText('Earliest answer · 2292')
      const practice = await saved(page)
      expect(practice.release).toBe('practice-1')

      await server.close()
      server = await serve(gameDir)
      await page.evaluate(async () => (await navigator.serviceWorker.ready).update())
      await ready('waiting')
      const caches = await installed()
      expect(caches).toHaveLength(2)
      expect(caches).toContain(oldCache)
      const [nextCache] = caches.filter((c) => c !== oldCache)
      await page.goto('about:blank')
      await context.setOffline(true)
      expect((await page.goto(url))?.fromServiceWorker()).toBe(true)
      await hit('Continue')
      expect(await installed()).toEqual([nextCache])
      expect(await saved(page)).toEqual(practice)
      await hit('Advance to reply')
      await expect(main).toContainText('Received 2292')

      await openSlot(/Ross 128 b/)
      expect(await saved(page)).toEqual(ross)
      await hit('Guide')
      await hit('Notes')
      await expect(modal).toContainText(note)
      await key('Escape')
      await hit('Advance to reply')
      await expect(main).toContainText('Received 2289.02')
      expect((await saved(page)).observations).toEqual(ross.observations)
      expect((await saved(page)).report).toEqual(ross.report)
      await page.reload()
      await hit('Continue')
      await hit('Mail')
      await expect(button('Amara’s answer')).toHaveCount(1)
      await expect(button('Letter to Earth')).toHaveCount(1)
      await key('Escape')
      await openSlot(/Meridian b/)
      await expect(main).toContainText('Received 2292')
      await hit('Mail')
      await expect(button('Amara’s answer')).toHaveCount(1)
      await expect(button('Letter to Earth')).toHaveCount(1)
    } finally {
      await server.close()
    }
  })
}
