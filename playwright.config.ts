import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  use: {
    actionTimeout: 7500,
    baseURL: 'http://127.0.0.1:4180',
    viewport: { width: 1440, height: 810 },
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  workers: 2,
  webServer: {
    command: 'npm run preview -- --port 4180 --strictPort --bypass-lock',
    url: 'http://127.0.0.1:4180',
    reuseExistingServer: false,
  },
})
