import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { controls, saved, classify } from './actions'
import { verifyCampaign } from '../src/engine/backup'
import type { Campaign } from '../src/engine/campaign'
const file = 'docs/examples/meridian.json'
async function importFile(page: Page) {
  const { hit } = controls(page)
  await hit('Settings')
  await page.getByLabel('Import journey').setInputFiles(file)
  await hit('Import as new journey')
  await expect(page.getByRole('heading', { name: 'On the way home' })).toBeVisible()
}
async function library(page: Page) {
  return page.evaluate(
    () =>
      new Promise<Campaign[]>((resolve, reject) => {
        const open = indexedDB.open('the-light-we-sent')
        open.onsuccess = () => {
          const db = open.result
          const records = db.transaction('campaigns').objectStore('campaigns').getAll()
          records.onsuccess = () => {
            db.close()
            resolve(records.result)
          }
          records.onerror = () => reject(records.error)
        }
      }),
  )
}
test('Failed Send preserves the draft. Retry, duplicate activation and reload create one receipt', async ({
  page,
}) => {
  const { hit, main, button } = controls(page)
  await page.goto('/?practice')
  await hit('Begin')
  await hit('Open letter')
  await hit(/What does/)
  await hit('Day 1, 0.99')
  await hit('Day 5, 0.99')
  await hit(/Try spacing/)
  await hit(/Record candidate/)
  await classify(page, 'middle')
  await hit('Write now')
  await hit('Alternate personal line')
  await hit('Attach reconstruction')
  await hit('Review letter')
  const before = await saved(page)
  expect(before.stage).toBe('compose')
  // Abort the first transaction containing mail, before IDB commits it.
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (value, key) {
      const request = put.call(this, value, key)
      if (value?.report) {
        document.body.dataset.attempt = value.report.id + '-' + value.revision
        this.transaction.abort()
        IDBObjectStore.prototype.put = put
      }
      return request
    }
  })
  await button(/Send to Earth/).evaluate((el: HTMLButtonElement) => {
    el.click()
    el.click()
  })
  await expect(page.getByRole('alert')).toContainText('last save is intact')
  await expect(main).toContainText('Ready to send')
  expect(await saved(page)).toEqual(before)
  await button('Retry').evaluate((el: HTMLButtonElement) => {
    el.click()
    el.click()
  })
  await expect(main).toContainText('On the way home')
  const transit = await saved(page)
  expect(transit.revision).toBe(before.revision + 1)
  await expect(page.locator('body')).toHaveAttribute(
    'data-attempt',
    transit.report!.id + '-' + transit.revision,
  )
  expect(transit.report?.attachments).toHaveLength(1)
  expect(transit.report?.image?.kind).toBe('reconstruction')
  await page.reload()
  await hit('Continue')
  await button('Advance to reply').evaluate((el: HTMLButtonElement) => {
    el.click()
    el.click()
  })
  await expect(main).toContainText('Received 2284')
  expect((await saved(page)).keepsakes).toEqual(['drawing', 'reply-sound'])
  expect(await library(page)).toHaveLength(1)
})
test('Backup import checks before saving. A valid duplicate gets a fresh id and keeps its pin, text, and queued letter', async ({
  page,
}) => {
  const { hit, modal } = controls(page)
  await page.goto('/')
  await importFile(page)
  await hit('Guide')
  await hit('Notes')
  await page.getByLabel('Private note').fill('Which noise did she hear?')
  await hit('Save note')
  await expect.poll(async () => (await saved(page)).journal?.notes.length).toBe(1)
  await hit('Close')
  const first = await saved(page)
  await hit('Settings')
  const pending = page.waitForEvent('download')
  await hit('Export journey')
  const downloaded = await pending
  const contents = await readFile(await downloaded.path(), 'utf8')
  const original = verifyCampaign(JSON.parse(contents))
  expect(original).toEqual(first)
  const input = page.getByLabel('Import journey')
  for (const value of [
    '{',
    JSON.stringify({ ...first, version: 77 }),
    JSON.stringify({ ...first, release: 'unavailable' }),
    JSON.stringify({ ...first, year: 3000 }),
  ]) {
    await input.setInputFiles({
      name: 'incompatible.json',
      mimeType: 'application/json',
      buffer: Buffer.from(value),
    })
    await expect(modal.getByRole('alert')).toBeVisible()
    await expect(modal.getByRole('button', { name: 'Import as new journey' })).toHaveCount(0)
    expect(await library(page)).toEqual([first])
  }
  await input.setInputFiles(await downloaded.path())
  await hit('Import as new journey')
  await expect.poll(async () => (await library(page)).length).toBe(2)
  const second = await saved(page)
  expect(second.id).not.toEqual(first.id)
  expect(second.report?.id).not.toEqual(first.report?.id)
  expect(second.report?.text).toBe(first.report?.text)
  expect(second.observations).toEqual(first.observations)
  expect(second.release).toEqual('practice-1')
  expect(second.journal?.notes).toEqual(first.journal?.notes)
  await hit('Advance to reply')
  await expect(page.getByRole('main')).toContainText('Received 2292')
  const all = await library(page)
  expect(all.find((s) => s.id === first.id)).toEqual(first)
  expect(all.find((s) => s.id === second.id)?.reply?.recorded).toBe(2280)
})
test('Two tabs disagree. The stale choice can be kept as an independent journey', async ({
  context,
  page,
}) => {
  const { hit, main } = controls(page)
  await page.goto('/')
  await importFile(page)
  const other = await context.newPage()
  const b = controls(other)
  await other.goto('/')
  await b.hit('Continue')
  await expect(b.main).toContainText('On the way home')
  await hit('Advance to reply')
  await expect(main).toContainText('Received 2292')
  const first = await saved(page)
  await b.hit('Guide')
  await b.hit('Notes')
  await other.getByLabel('Private note').fill('Still listening.')
  await b.hit('Save note')
  await expect(other.getByRole('dialog', { name: 'Local storage' })).toContainText('saved first')
  await b.hit('Keep mine separately')
  await expect.poll(async () => (await library(page)).length).toBe(2)
  const all = await library(page)
  const otherRun = all.find((s) => s.id !== first.id)!
  expect(all.find((s) => s.id === first.id)).toEqual(first)
  expect(otherRun.journal?.notes[0].body).toBe('Still listening.')
  expect(otherRun.stage).toBe('transit')
  expect(otherRun.reply).toBeUndefined()
  await other.close()
})
test('An incompatible local record stays available for recovery without obscuring a compatible journey', async ({
  page,
}) => {
  await page.goto('/')
  await importFile(page)
  const original = await saved(page)
  const invalid = { ...original, id: 'newer', version: 42 }
  await page.evaluate(
    (value) =>
      new Promise<void>((resolve) => {
        const req = indexedDB.open('the-light-we-sent')
        req.onsuccess = () => {
          const db = req.result
          const tx = db.transaction('campaigns', 'readwrite')
          tx.objectStore('campaigns').put(value)
          tx.oncomplete = () => {
            db.close()
            resolve()
          }
        }
      }),
    invalid,
  )
  await page.reload()
  const { hit, modal, main } = controls(page)
  await hit(/A saved journey/)
  await expect(modal).toContainText('different reader')
  const pending = page.waitForEvent('download')
  await hit(/Export unreadable/)
  const raw = JSON.parse(await readFile(await (await pending).path(), 'utf8'))
  expect(raw).toEqual(invalid)
  await hit('Check again')
  await hit('Close')
  await hit('Continue')
  await expect(main).toContainText('On the way home')
  const all = await library(page)
  expect(all).toContainEqual(invalid)
  expect(all).toContainEqual(original)
})
test('Denied storage is explicit. A temporary journey can still be exported', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', {
      get() {
        throw new Error('blocked')
      },
    })
  })
  await page.goto('/')
  const { hit, main } = controls(page)
  await hit('Retry')
  await hit('Continue in memory')
  await hit('Begin')
  await expect(page.getByText(/Temporary session · Export/)).toBeVisible()
  await expect(main).toContainText('Lumen, tell me')
  await hit('Settings')
  const pending = page.waitForEvent('download')
  await hit('Export journey')
  const first = verifyCampaign(JSON.parse(await readFile(await (await pending).path(), 'utf8')))
  expect(first.stage).toBe('wake')
})

test('Matching concurrent receipts are idempotent, conflicting revisions can switch to the stored journey', async ({
  page,
  context,
}) => {
  const a = controls(page)
  await page.goto('/')
  await importFile(page)
  const tab = await context.newPage()
  const b = controls(tab)
  await tab.goto('/')
  await b.hit('Continue')
  await expect(b.main).toContainText('On the way home')
  const sent = await saved(page)
  await Promise.all([a.hit('Advance to reply'), b.hit('Advance to reply')])
  for (const p of [a, b]) await expect(p.main).toContainText('Received 2292')
  expect((await saved(page)).revision).toBe(sent.revision + 1)
  await a.hit('Close letter')
  await expect(a.main).toContainText('I listened twice.')
  await b.hit('Guide')
  await b.hit('Notes')
  await tab.getByLabel('Private note').fill('A different change.')
  await b.hit('Save note')
  await b.hit('Load newer journey')
  await expect(b.main).toContainText('I listened twice.')
  expect(await library(tab)).toHaveLength(1)
  const final = await saved(tab)
  expect(final.journal).toBeUndefined()
  expect(final.keepsakes).toEqual(['drawing', 'reply-sound'])
  await tab.close()
})
