import { test as base, expect, type Page } from '@playwright/test'

/** A 1x1 image to stand in for every poster. */
const POSTER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)

/** Taps within half a second of the last move are ignored (shared/utils/tap-guard.ts). */
const TAP_PAUSE_MS = 550

/** Plays the game the way a player does, one tap at a time. */
export class Game {
  constructor(readonly page: Page) {}

  /** The title screen's way in. */
  get ticket() {
    return this.page.getByRole('link', { name: 'Get your ticket' })
  }

  /** The big poster that takes over the screen after a pick. */
  get reveal() {
    return this.page.locator('.reveal')
  }

  /** Where the run is, in the bar at the top, such as "Year 2 of 4". */
  get status() {
    return this.page.locator('.game-shell__status')
  }

  /** The small line that says which finals screen this is, such as "Round 1 · Quarterfinal 1 of 2". */
  get finalsCaption() {
    return this.page.locator('.finals-header__eyebrow')
  }

  get matchFilms() {
    return this.page.getByRole('group', { name: 'Pick one of two films' }).getByRole('button')
  }

  heading(name: string) {
    return this.page.getByRole('heading', { name, exact: true })
  }

  film(title: string) {
    return this.page.getByRole('main').getByRole('button', { name: title })
  }

  async start(year: number, track = 'All Genres') {
    await this.page.goto('/start')
    await this.page.getByRole('radio', { name: track }).check()
    await this.page.getByLabel('Start year').selectOption(String(year))
    await this.page.getByRole('button', { name: 'Play', exact: true }).click()
    await this.onYear(year)
  }

  async onYear(year: number) {
    await expect(this.heading(`Pick your ${year} film`)).toBeVisible()
    await expect(this.reveal).toHaveCount(0)
  }

  async tap(name: string) {
    await this.page.waitForTimeout(TAP_PAUSE_MS)
    await this.page.getByRole('button', { name, exact: true }).click()
  }

  async tapFilm(title: string) {
    await this.page.waitForTimeout(TAP_PAUSE_MS)
    await this.film(title).click()
  }

  /** Keeps a film and clicks its reveal away. */
  async keep(title: string) {
    await this.tapFilm(title)
    await this.endReveal()
  }

  async endReveal() {
    await expect(this.reveal).toBeVisible()
    await this.page.waitForTimeout(TAP_PAUSE_MS)
    await this.reveal.click()
    await expect(this.reveal).toHaveCount(0)
  }

  async skip() {
    await this.tap('Skip this year')
  }

  /** Plays the years in order: a film's name keeps that film, and null skips the year. */
  async playYears(years: [year: number, name: string | null][]) {
    for (const [year, name] of years) {
      await this.onYear(year)
      if (name) await this.keep(`${name} ${year}`)
      else await this.skip()
    }
  }

  /** The titles of the two films facing off, in the order shown. */
  async matchTitles() {
    await expect(this.matchFilms).toHaveCount(2)
    return this.matchFilms.locator('.poster-card__title').allTextContents()
  }
}

export const test = base.extend<{ game: Game; seenTutorial: boolean }>({
  /** Whether this browser has seen the tutorial, so Play goes straight to the run. */
  seenTutorial: [true, { option: true }],
  // Each worker is its own visitor, as players are. From one address, the tests together
  // would go over the game's limit on requests a minute (server/middleware/rate-limit.ts).
  extraHTTPHeaders: async ({ extraHTTPHeaders }, use, { workerIndex }) => {
    await use({ ...extraHTTPHeaders, 'x-forwarded-for': `10.0.0.${workerIndex + 1}` })
  },
  // Every test gets this page: nothing leaves the machine, and a script error fails the test.
  page: async ({ page, baseURL, seenTutorial }, use) => {
    if (seenTutorial) {
      await page.addInitScript(() => localStorage.setItem('last-frame-standing:tutorial', 'seen'))
    }
    const problems: string[] = []
    page.on('pageerror', (error) => problems.push(`Script error: ${error.message}`))
    await page.route(
      (url) => url.origin !== baseURL,
      (route) => {
        const url = new URL(route.request().url())
        if (url.hostname === 'image.tmdb.org') {
          return route.fulfill({ contentType: 'image/png', body: POSTER })
        }
        problems.push(`Request to another site: ${url.href}`)
        return route.abort()
      },
    )
    await use(page)
    expect(problems).toEqual([])
  },
  game: async ({ page }, use) => {
    await use(new Game(page))
  },
})

export { expect }
