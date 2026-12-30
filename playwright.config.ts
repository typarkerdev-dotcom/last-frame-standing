import { defineConfig, devices } from '@playwright/test'

const PORT = 4173
const inCi = Boolean(process.env.CI)

// The browser tests, in test/e2e. They play the real built game, with made-up
// films in a throwaway database. See "Browser tests" in README.md.
export default defineConfig({
  testDir: 'test/e2e',
  fullyParallel: true,
  // The tests mostly wait on the game's own pauses, so they can share a core.
  workers: 4,
  timeout: 60_000,
  forbidOnly: inCi,
  retries: inCi ? 1 : 0,
  reporter: inCi ? [['github'], ['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npm run build && node test/e2e/server.ts',
    env: { PORT: String(PORT) },
    url: `http://127.0.0.1:${PORT}/api/tracks`,
    timeout: 180_000,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
  },
})
