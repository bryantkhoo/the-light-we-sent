import { test, expect, type Locator } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { controls, saved } from './actions'
import { measureText } from './contrast'

const review = process.env.REVIEW_DIR
const verifyColors = process.env.CHECK_PIXELS === '1'
for (const [width, height] of [
  [1280, 720],
  [1440, 810],
  [390, 844],
  ...(process.env.EXTRA_SIZES
    ? [
        [1366, 768],
        [1920, 1080],
      ]
    : []),
]) {
  const phone = width === 390
  test.describe(width + ' × ' + height, () => {
    test.use({
      viewport: { width, height },
      hasTouch: phone,
      isMobile: phone,
      reducedMotion: 'reduce',
    })
    test('First Light · focus, framing, artwork, targets, camera and dates', async ({
      page,
    }, info) => {
      // The colour audit decodes two extra full-resolution PNGs per scene.
      test.setTimeout(verifyColors ? 360_000 : 200_000)
      const { button, main, modal } = controls(page)
      const hit = async (name: string | RegExp) => {
        const el = button(name).first()
        await (phone ? el.tap() : el.click())
      }
      const press = async (el: Locator) => {
        await (phone ? el.tap() : el.click())
      }
      const issues: string[] = []
      const colors: Record<string, Awaited<ReturnType<typeof measureText>>> = {}
      const frames: string[] = []
      const out = review && join(review, String(width))
      if (out) await mkdir(out, { recursive: true })
      const frame = async (name: string, canScroll = false) => {
        await page.evaluate(async () => {
          await document.fonts.ready
          await Promise.all(Array.from(document.images, (img) => img.decode()))
        })
        const issuesHere = await page.evaluate(
          ({ phone, canScroll }) => {
            const problems: string[] = []
            const modal = document.querySelector('dialog[open]')
            const visible = modal ?? document.querySelector('main')!
            if (visible.scrollWidth > visible.clientWidth + 1)
              problems.push('horizontal scroll ' + (visible.scrollWidth - visible.clientWidth))
            if (!modal && !canScroll && !phone && visible.scrollHeight > visible.clientHeight + 1)
              problems.push('vertical scroll ' + (visible.scrollHeight - visible.clientHeight))
            const parent = modal ?? document.body
            for (const el of parent.querySelectorAll('button,input,summary,select')) {
              const r = el.getBoundingClientRect()
              if (!r.width || !r.height) continue
              const label = [
                el.tagName,
                el.getAttribute('aria-label') ?? el.textContent?.trim().slice(0, 35),
              ].join(' ')
              if (r.left < -1 || r.right > innerWidth + 1)
                problems.push(label + ' outside ' + [r.left, r.right])
              if (phone && Math.min(r.width, r.height) < 43.9)
                problems.push(label + ' ' + r.width + ' × ' + r.height)
            }
            return problems
          },
          { phone, canScroll },
        )
        if (issuesHere.length) {
          console.log(width, name, issuesHere)
          issues.push(name + ' · ' + issuesHere.join(', '))
        }
        if (out) await page.screenshot({ path: join(out, name + '.png'), animations: 'disabled' })
        if (verifyColors) {
          const result = await measureText(page)
          colors[name] = result
          if (result.low.length) issues.push(name + ' · contrast ' + JSON.stringify(result.low))
        }
        frames.push(name)
      }
      await page.goto('/')
      await expect(button('Begin')).toBeEnabled()
      await frame('01-title')
      await hit('Begin')
      await hit(/Look closer/)
      await frame('02-earth')
      await hit(/Observe Earth/)
      await hit(/Visit Venus/)
      await frame('03-venus')
      await hit(/Compare atmospheres/)
      await frame('04-comparison')
      await hit('Earth')
      await hit('Earth')
      await hit(/Band B,/)
      await hit('Open star map')
      await hit(/^Ross 128 b/)
      await frame('05-map')
      await hit('Preview course')
      await hit('Halfway')
      await frame('06-forecast', true)
      await hit(/Launch to Ross/)
      await hit('Enter orbit')
      // These scenes change only after the save completes. Check the actual
      // destination of the click before sampling contrast or capturing a frame.
      await expect(main).toHaveAccessibleName('First Light · Arrival')
      await frame('07-arrival')
      await hit('Find home')
      await frame('08-home', true)
      await hit('Close')
      await hit('Wait for signal')
      await hit('Open letter')
      await frame('09-whale')
      await hit('Mail')
      await hit('Follow signal')
      await hit('Halfway')
      await frame('10-intercept', true)
      await hit('Close')
      await hit(/What does/)
      await hit('Day 1, 0.99')
      await hit('Day 5, 0.99')
      await hit(/Try spacing/)
      await frame('11-fold')
      await hit(/Record candidate/)
      await hit('Align dips')
      await frame('12-kepler')
      await hit(/Record a possible/)
      await hit(/Observe atmosphere/)
      await hit(/✓ Match/)
      await hit(/× Mismatch/)
      await hit(/✓ Match/)
      await frame('13-spectrum')
      await hit(/A alone/)
      const globe = main.locator('canvas.globe')
      await expect(globe).toHaveAttribute('data-ready', 'true')
      await frame('14-world')
      await hit('Rotate east')
      await expect.poll(async () => (await saved(page)).angle).toBe(15)
      const before = await saved(page)
      const sky = main.locator('.orbit-sky canvas')
      const pixels = async (el: Locator) => el.evaluate((n: HTMLCanvasElement) => n.toDataURL())
      const original = await pixels(globe),
        stars = await pixels(sky)
      await hit('Explain this')
      await hit('Replay lesson')
      await hit('Hide the imagined surface')
      await hit('Done')
      expect(await pixels(globe)).toEqual(original)
      expect(await pixels(sky)).toEqual(stars)
      expect(await saved(page)).toEqual(before)
      await hit('Evidence')
      const method = main.locator('summary')
      await press(method)
      await main.getByRole('table').scrollIntoViewIfNeeded()
      await expect(main.getByRole('table')).toBeInViewport()
      await frame('15-evidence', true)
      await press(method)
      await hit('Compare size')
      await frame('16-size')
      await hit('Compare delivery dates')
      await hit(/Observe again/)
      await frame('17-decision')
      await hit(/Spend 8 years/)
      await hit(/Confirm 8/)
      await expect(main).toHaveAccessibleName('First Light · A second observation')
      await hit(/× Mismatch/)
      await hit(/× Mismatch/)
      await hit(/✓ Match/)
      await frame('18-repeat')
      await hit(/did not repeat/)
      await hit('Write with both readings')
      await hit('Attach reconstruction')
      await hit('Review letter')
      await frame('19-letter')
      await hit(/Send to Earth/)
      await hit('Halfway')
      await frame('20-signal')
      await hit('Advance to reply')
      await expect(main).toHaveAccessibleName('First Light · Amara’s reply')
      await frame('21-reply')
      await hit('Close letter')
      await expect(main).toHaveAccessibleName('First Light · Back at the shore')
      await frame('22-shore')
      const tide = await button('Watch the tide').boundingBox()
      const years = await button('Replay the years').boundingBox()
      expect(tide).toBeTruthy()
      expect(years).toBeTruthy()
      if (tide && years) {
        expect(years.y).toBeCloseTo(tide.y, 0)
        expect(years.x - tide.x - tide.width).toBeGreaterThanOrEqual(20)
      }
      await hit('Watch the tide')
      await expect(button('Back to the shore')).toBeFocused()
      await frame('22b-tide')
      await hit('Back to the shore')
      await expect(button('Watch the tide')).toBeFocused()
      await hit('Replay the years')
      await expect(button('Back to the shore')).toBeFocused()
      await expect(button('Play replay')).toHaveCount(0)
      await frame('22c-journey')
      await hit(/2267.01 My letter/)
      await expect(main.locator('.years-model canvas.globe')).toHaveAttribute('data-ready', 'true')
      await frame('22d-letter')
      await hit(/2289.02 Her reply/)
      await frame('22e-return')
      await hit('Back to the shore')
      await expect(button('Replay the years')).toBeFocused()
      await hit('Reopen the Atlas')
      await hit(/Simulated spectra/)
      await press(modal.locator('summary').last())
      await modal.getByRole('table').last().scrollIntoViewIfNeeded()
      await frame('23-traces', true)
      await hit('Close')
      await hit('Mail')
      await hit('Amara’s drawing')
      await frame('24-mail', true)
      await hit('Close')
      const r = await saved(page)
      const data = JSON.stringify(
        {
          width,
          height,
          seed: r.seed,
          release: r.release,
          route: r.target.id,
          frames,
          issues,
          colors,
        },
        null,
        2,
      )
      if (out) await writeFile(join(out, 'review.json'), data)
      await info.attach('review-result', { body: data, contentType: 'application/json' })
      expect(issues).toEqual([])
    })
  })
}
