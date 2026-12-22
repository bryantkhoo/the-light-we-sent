import { test, expect } from '@playwright/test'
import { controls, toMap } from './actions'

for (const [name, year, firstSignal] of [
  ['Proxima Cen b', '2221.23', '2252.25'],
  ['Ross 128 b', '2255.04', '2259.01'],
  ['GJ 876 b', '2276.19', '2260'],
]) {
  test('Course, source, mail privacy and sky · ' + name, async ({ page }) => {
    const { hit, main, modal, key } = controls(page)
    await page.goto('/')
    await toMap(page)
    await hit('Pin Proxima Cen')
    await hit('Pin Ross 128')
    await hit(/Switch to Ross/)
    await expect(main.getByRole('heading', { name: 'Ross 128 b' })).toBeVisible()
    await hit(new RegExp('^' + name))
    await hit('Source record')
    await expect(modal).toContainText('estimated')
    await expect(modal).toContainText('NASA Exoplanet Archive')
    await key('Escape')
    await hit('Preview course')
    await hit('Wait 8 years')
    await hit('Halfway')
    await expect(main).not.toContainText('Amara')
    await hit('Cancel')
    await expect(page.locator('.chronometer')).toContainText('2200')
    await hit('Preview course')
    await hit('Launch to ' + name)
    await hit('Skip crossing')
    await expect(page.locator('.chronometer')).toContainText(year)
    await hit('Find home')
    await expect(modal).toContainText('Earth is unresolved')
    if (name.startsWith('Proxima')) await expect(modal).toContainText('Cassiopeia')
    await hit('Compare skies')
    await hit('From Earth')
    await expect(modal.locator('.star-label')).toHaveCount(2)
    await hit('Solar System diagram')
    await hit('All orbits')
    await expect(modal).toContainText('Neptune')
    await key('Escape')
    await expect(page.locator('.chronometer')).toContainText(year)
    if (name !== 'GJ 876 b') {
      await hit('Mail')
      await expect(modal).toContainText('No transmissions received')
      await expect(modal).not.toContainText('Amara')
      await key('Escape')
      await hit('Wait for signal')
    } else await expect(main).toContainText('during the crossing')
    await hit('Open letter')
    await expect(main).toContainText('Received ' + firstSignal)
    await expect(main).toContainText('Amara, age 6')
  })
}
