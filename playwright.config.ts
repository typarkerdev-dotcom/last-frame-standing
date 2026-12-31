import { defineConfig, devices } from '@playwright/test'

const PORT = 4173
/** The same build, served under a path the way tylerparkerdev.com does (portfolio-path.spec.ts). */
const PORTFOLIO_PORT = 4273
const inCi = Boolean(process.env.CI)

// The browser tests, in test/e2e. They play the real built game, with made-up
// films in a throwaway database. See "Browser tests" in README.md.
export default defineConfig({
  testDir: 'test/e2e',
  fullyParallel: true,
  // The tests mostly wait on the game's own pauses, so several can share a core.
  workers: 8,
  timeout: 60_000,
  forbidOnly: inCi,
  retries: inCi ? 1 : 0,
  reporter: inCi
    ? [['github'], ['list'], ['html', { open: 'never' }], ['./test/e2e/retried-tests-reporter.ts']]
    : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  // Playwright waits for each server before it starts the next, so the second one
  // can use the first one's build.
  webServer: [
    {
      command: 'npm run build && node test/e2e/server.ts',
      // Nothing listens there: errors.spec.ts catches the reports in the browser.
      env: { PORT: String(PORT), NUXT_PUBLIC_SENTRY_DSN: 'http://key@127.0.0.1:4999/1' },
      url: `http://127.0.0.1:${PORT}/api/tracks`,
      timeout: 180_000,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
    },
    {
      command: 'node test/e2e/server.ts',
      env: { PORT: String(PORTFOLIO_PORT), NUXT_APP_BASE_URL: '/last-frame-standing/' },
      url: `http://127.0.0.1:${PORTFOLIO_PORT}/last-frame-standing/api/tracks`,
      timeout: 60_000,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
    },
  ],
})
