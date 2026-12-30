import type { Page } from '@playwright/test'
import type { Numbers } from '../../shared/utils/numbers'
import type { PlayCount } from '../../shared/utils/signals'
import { expect, test } from './game'

/** Collects every count the page sends, and still lets the server answer. */
function listen(page: Page) {
  const sent: PlayCount[] = []
  page.on('request', (request) => {
    if (request.url().endsWith('/api/counts')) sent.push(...request.postDataJSON().counts)
  })
  return sent
}

/** What the game does when the player leaves the tab, without the wait. */
const leaveTab = (page: Page) =>
  page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    Reflect.deleteProperty(document, 'visibilityState')
  })

test('a run is counted once per step, through Undo and a refresh', async ({ game, page }) => {
  const sent = listen(page)
  await game.start(1993)
  await game.keep('Harbor 1993')
  await game.skip()
  await game.onYear(2010)
  await leaveTab(page)
  await page.reload()
  await game.keep('Comet 2010')
  await game.tap('Undo 2010 pick')
  await game.keep('Harbor 2010')
  await game.tap('Start the gauntlet')
  await game.tapFilm('Harbor 1993')
  await game.endReveal()
  await game.tap('See your run')

  const saved = page.waitForResponse((r) => r.url().endsWith('/api/counts') && r.status() === 204)
  await game.tap('Play again')
  await expect(game.heading('Set up your run')).toBeVisible()
  await leaveTab(page)
  await saved

  expect(sent).toEqual([
    { signal: 'run-started' },
    { signal: 'year-skipped', track: 'all-genres', year: 2001 },
    { signal: 'run-finished' },
    { signal: 'decade-finals-finished' },
    { signal: 'gauntlet-started' },
    { signal: 'gauntlet-completed' },
    { signal: 'play-again' },
  ])
})

test('skipping a year whose films did not load is not counted', async ({ game, page }) => {
  const sent = listen(page)
  await page.route('**/api/shortlists/all-genres/2010', (route) => route.fulfill({ status: 500 }))
  await game.start(2001)
  await game.skip()
  await expect(page.getByRole('alert')).toContainText("The films for 2010 didn't load")
  await game.skip()
  await expect(game.heading("That's every year")).toBeVisible()
  await leaveTab(page)
  await expect
    .poll(() => sent.map(({ signal }) => signal))
    .toEqual(['run-started', 'year-skipped', 'run-finished'])
})

const numbers: Numbers = {
  totals: {
    'run-started': 40,
    'run-finished': 25,
    'year-skipped': 61,
    'decade-finals-finished': 22,
    'gauntlet-started': 20,
    'gauntlet-completed': 15,
    'play-again': 6,
  },
  skips: [
    { track: 'horror', year: 1990, count: 9 },
    { track: 'all-genres', year: 2010, count: 4 },
  ],
  since: '2026-12-30',
  filmDataAgeDays: 3,
}

test('the numbers page shows the totals for a period', async ({ page }) => {
  let fail = true
  await page.route('**/api/numbers?*', (route) => {
    if (fail) return route.fulfill({ status: 500 })
    const week = route.request().url().endsWith('period=7')
    return route.fulfill({
      json: week ? { ...numbers, totals: { ...numbers.totals, 'run-started': 30 } } : numbers,
    })
  })
  await page.goto('/numbers')
  await expect(page.getByRole('alert')).toContainText("The numbers didn't load")
  fail = false
  await page.getByRole('button', { name: 'Try again' }).click()

  const main = page.getByRole('main')
  await expect(main).toContainText('38% of started runs crowned a film (15 of 40).')
  await expect(page.getByRole('row', { name: 'Decade finals finished 22 55%' })).toBeVisible()
  await expect(page.getByRole('row', { name: '1990 Horror 9' })).toBeVisible()
  await expect(main).toContainText('Counting since December 30, 2026')
  await expect(main).toContainText('Film data last refreshed 3 days ago')

  await page.getByRole('radio', { name: 'Last 7 days' }).check()
  await expect(main).toContainText('50% of started runs crowned a film (15 of 30).')
})

test('the real numbers load, and nothing in the game links to them', async ({ page }) => {
  const response = await page.goto('/numbers')
  expect(response!.headers()['x-robots-tag']).toBe('noindex')
  await expect(page.getByRole('heading', { name: 'Where players leave' })).toBeVisible()
  await page.goto('/')
  await expect(page.locator('a[href*="numbers"]')).toHaveCount(0)
})
