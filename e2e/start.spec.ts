import { test, expect } from '@playwright/test'

test('loads locally without third party resources', async ({ page, baseURL }) => {
  const faults: string[] = []
  page.on('pageerror', (error) => faults.push(error.message))
  await page.route('**/*', (route) => {
    const url = route.request().url()
    if (!url.startsWith(baseURL! + '/')) {
      faults.push(url)
      return route.abort()
    }
    return route.continue()
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /the light we sent/i })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Begin', exact: true })).toBeEnabled()
  expect(faults).toEqual([])
})
