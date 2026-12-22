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
