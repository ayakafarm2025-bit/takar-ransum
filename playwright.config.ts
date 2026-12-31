import { defineConfig } from '@playwright/test'

// Uji berjalan pada hasil build (dist), karena mode tanpa internet hanya aktif di sana.
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  use: { baseURL: 'http://localhost:4173', viewport: { width: 360, height: 740 }, hasTouch: true, locale: 'id-ID', timezoneId: 'Asia/Jakarta' },
  webServer: { command: 'npm run preview', url: 'http://localhost:4173', reuseExistingServer: false },
})
