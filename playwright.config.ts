import { defineConfig } from '@playwright/test'
import { gameDir, kit } from './e2e/kit'

export default defineConfig({
  testDir: './e2e',
  timeout: kit ? 75_000 : 45_000,
  use: {
    actionTimeout: kit ? 15_000 : 7500,
    baseURL: 'http://127.0.0.1:4180',
    viewport: { width: 1440, height: 810 },
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  workers: 2,
  webServer: {
    command: kit
      ? 'python3 -m http.server 4180 --bind 127.0.0.1'
      : 'npm run preview -- --port 4180 --strictPort --bypass-lock',
    cwd: kit ? gameDir : undefined,
    url: 'http://127.0.0.1:4180',
    reuseExistingServer: false,
  },
})
