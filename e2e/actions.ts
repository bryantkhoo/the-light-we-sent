import { type Page } from '@playwright/test'

export function controls(page: Page) {
  const button = (name: string | RegExp) =>
    page.getByRole('button', { name, exact: typeof name === 'string' })
  const hit = (name: string | RegExp) => button(name).first().click()
  const key = (key: string) => page.keyboard.press(key)
  const main = page.getByRole('main')
  const modal = page.getByRole('dialog')
  return { button, hit, key, main, modal }
}
export async function toMap(page: Page) {
  const { hit, key } = controls(page)
  await hit('Begin')
  await hit(/Look closer/)
  await key('e')
  await hit(/Visit Venus/)
  await key('e')
  await hit('Earth')
  await hit('Earth')
  await hit(/Band B,/)
  await hit('Open star map')
}
export async function depart(page: Page, name: string) {
  const { hit } = controls(page)
  await hit(new RegExp('^' + name))
  await hit('Preview course')
  await hit('Launch to ' + name)
  await hit(/Enter orbit|Skip crossing/)
}
import type { Campaign } from '../src/engine/campaign'
import type { Route } from '../src/engine/evidence'
export async function saved(page: Page) {
  return page.evaluate(
    () =>
      new Promise<Campaign>((resolve, reject) => {
        const open = indexedDB.open('the-light-we-sent')
        open.onsuccess = () => {
          const db = open.result
          const data = db.transaction('campaigns').objectStore('campaigns').getAll()
          data.onerror = () => reject(data.error)
          data.onsuccess = () => {
            db.close()
            resolve(
              data.result.find((r) => r.id === localStorage.getItem('tlws.last')) ?? data.result[0],
            )
          }
        }
      }),
  )
}
export async function survey(page: Page) {
  const { hit } = controls(page)
  await hit('Day 1, 0.99')
  await hit('Day 5, 0.99')
  await hit(/Try spacing/)
  await hit(/Record candidate/)
  await hit('Align dips')
  await hit(/Record a possible/)
  await hit(/Observe atmosphere/)
}
export async function classify(page: Page, route: Route, second = false, unsure = false) {
  const { hit } = controls(page)
  const yes = /✓ Match/,
    no = /× Mismatch/,
    blank = /— Missing/
  const sequence = second
    ? { near: [yes, yes, yes], middle: [no, no, yes], far: [yes, blank, yes] }
    : { near: [yes, blank, yes], middle: [yes, no, yes], far: [yes, yes, blank] }
  for (const name of sequence[route]) await hit(name)
  await hit(unsure ? /I need another/ : /A alone|Two bands|did not repeat|A repeated/)
}
