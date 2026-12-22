import { test, expect } from '@playwright/test'
import { controls, toMap, depart, saved, survey, classify } from './actions'
import { planets, manifest } from '../src/data/catalogue'
import { BIRTH, PIER, date } from '../src/engine/clock'
import { memoryLines, reflections, type Memory } from '../src/engine/story'

for (const p of planets)
  for (const wait of [false, true])
    for (const memory of Object.keys(memoryLines) as Memory[]) {
      const branch = [p.route, wait ? 'wait' : 'now', memory].join('/')
      test('Matrix · ' + branch, async ({ page }, info) => {
        test.setTimeout(80_000)
        const { hit, main, modal, button, key } = controls(page)
        const errors: string[] = []
        page.on('pageerror', (err) => errors.push(err.message))
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await page.goto('/')
        await toMap(page)
        await depart(page, p.name)
        if (p.route !== 'far') await hit('Wait for signal')
        await hit('Open letter')
        await hit(memoryLines[memory][0])
        await survey(page)
        const ready = Math.max(2200 + p.ly * 5, 2248 + p.ly)
        const sent = ready + (wait ? 8 : 0),
          received = sent + p.ly,
          returned = received + p.ly
        const unsure = memory === 'sound' && p.route === 'near'
        await classify(page, p.route, false, unsure)
        await expect(main).toContainText('Reconstruction')
        await hit('Rotate east')
        await hit('Compare delivery dates')
        await expect(main).toContainText(date(received))
        await expect(main).not.toContainText(/harbour|pier|granddaughter/i)
        if (wait) {
          await hit(/Observe again/)
          await hit(/Spend 8/)
          await hit(/Confirm 8 years/)
          await classify(page, p.route, true, unsure)
          await hit('Write with both readings')
        } else await hit('Write now')
        await expect(main.locator('.plot')).toHaveCount(wait ? 2 : 1)
        if (memory === 'drawing') await hit('Attach reconstruction')
        if (unsure) await expect(main).toContainText('I can’t tell')
        await hit('Review letter')
        await expect(main).toContainText(memoryLines[memory][1])
        await expect(main).not.toContainText(/confirmed ocean|found an ocean|found your ocean/i)
        await hit('Send to Earth · ' + date(received))
        await expect(main).toContainText('Earliest answer · ' + date(returned))
        await expect(main).not.toContainText(/timber|iron rail|school|daughter|granddaughter/)
        await hit('Advance to reply')
        await expect(main).toContainText('Recorded ' + date(received))
        await expect(main).toContainText('Received ' + date(returned))
        await expect(main).toContainText('Amara, age ' + Math.floor(received - BIRTH))
        const rail = received < PIER ? 'iron' : 'timber'
        await expect(main).toContainText(rail + ' rail')
        if (memory === 'promise') {
          await hit('Open marked copy')
          await expect(main.locator('.annotated')).toBeVisible()
        } else if (memory === 'sound') {
          await hit('Listen over the planet')
          await expect(main).toContainText('Reconstruction')
          await hit('Play captions')
          await expect(main).toContainText('Wind brushes')
          await hit('Stop captions')
        } else {
          await hit('Place both drawings together')
          await expect(main.locator('.whale-pair img')).toHaveCount(2)
        }
        await hit('Close letter')
        await expect(main).toContainText(reflections[memory][0])
        await page.reload()
        await hit('Continue')
        await expect(main).toContainText(reflections[memory][1])
        const bulletin = returned >= PIER + p.ly
        const beforeReplay = await saved(page)
        await hit('Replay the years')
        const dates = main.getByRole('navigation', { name: 'Letters in time order' })
        await expect(button('Play replay')).toHaveCount(0)
        await expect(dates.getByText('Pier news')).toHaveCount(bulletin ? 1 : 0)
        await expect(dates.getByText('In my inbox')).toHaveCount(wait || p.route === 'far' ? 1 : 0)
        await hit(date(sent) + ' My letter')
        await expect(main.locator('.years-model')).toContainText(
          memory === 'drawing' ? 'Reconstruction' : 'Simulated evidence',
        )
        await hit(date(received) + ' She reads it')
        await expect(main).toContainText('Amara on Earth · age ' + Math.floor(received - BIRTH))
        await expect(main).toContainText(
          memory === 'sound'
            ? 'record the sea'
            : memory === 'drawing'
              ? 'another whale'
              : 'in the margin',
        )
        await hit(date(returned) + ' Her reply')
        await expect(main).toContainText('she was ' + Math.floor(returned - BIRTH) + ' on Earth')
        await expect(main).toContainText('I see Earth as it was in ' + date(received))
        await key('Escape')
        expect(await saved(page)).toEqual(beforeReplay)
        await hit('Reopen the Atlas')
        const mail = modal.locator('.mailrow')
        await expect(mail).toHaveCount(bulletin ? 4 : 3)
        await expect(button('Amara’s answer')).toHaveCount(1)
        await expect(button('Letter to Earth')).toHaveCount(1)
        await expect(button('Amara’s drawing')).toHaveCount(1)
        if (bulletin) await expect(mail.nth(2)).toContainText('Harbour bulletin')
        await hit(/View layers/)
        await hit('Rotate east')
        await modal.getByRole('button', { name: 'Atlas', exact: true }).click()
        await hit('Letter to Earth')
        await expect(modal.locator('.plot')).toHaveCount(wait ? 2 : 1)
        if (memory === 'drawing') await expect(modal).toContainText('Reconstruction')
        await key('Escape')
        await hit(/Follow a lead/)
        await main.locator('.choices button').last().click()
        await hit('Back to the shore')
        await expect(page.locator('.chronometer')).toContainText(date(returned))
        const run = await saved(page)
        expect(run.release).toBe(manifest.id)
        expect(run.year).toBeCloseTo(returned, 8)
        expect(run.reply!.attachment).toBe(memory)
        expect(run.report!.memory).toBe(memory)
        expect(run.report!.attachments.length).toBe(wait ? 2 : 1)
        expect(run.report!.image?.angle).toEqual(memory === 'drawing' ? 15 : undefined)
        expect(run.angle).toBe(30)
        expect(run.keepsakes).toEqual(['drawing', 'reply-' + memory])
        expect(run.lead).toBe(1)
        expect(errors).toEqual([])
        await info.attach('matrix-result', {
          contentType: 'application/json',
          body: JSON.stringify({
            release: run.release,
            seed: run.seed,
            branch,
            rail: run.reply!.rail,
            age: run.reply!.age,
            expected: [sent, received, returned],
            actual: [run.report!.recorded, run.report!.reaches, run.reply!.reaches],
          }),
        })
      })
    }
