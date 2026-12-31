import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test, type Game } from './game'

// The card with who made a film, opened from the end-of-run screen.

/** Plays 1993 to 2010, keeping these films, and crowns the first. */
async function finish(game: Game, [first, second, third]: [string, string | null, string | null]) {
  await game.start(1993)
  await game.playYears([
    [1993, first],
    [2001, second],
    [2010, third],
  ])
  const start = game.page.getByRole('button', { name: 'Start the gauntlet' })
  await expect(start).toBeVisible()
  await game.tap('Start the gauntlet')
  const recap = game.heading('THE GAUNTLET')
  while (!(await recap.isVisible())) {
    const titles = await game.matchTitles()
    const caption = await game.finalsCaption.textContent()
    await game.tapFilm(titles.find((title) => title === `${first} 1993`) ?? titles[0]!)
    if (caption?.includes('The final')) await game.endReveal()
    else await expect(game.finalsCaption).not.toHaveText(caption!)
  }
  await game.tap('See your run')
  await expect(game.heading("That's a wrap")).toBeVisible()
}

const card = (page: Page) => page.getByRole('dialog')
const row = (page: Page, title: string) =>
  page.locator('.wrap__keepers').getByRole('button', { name: title })

/** The card's lines as text, such as "Writers: A, B". */
const lines = (page: Page) =>
  card(page)
    .locator('.film-card__line')
    .evaluateAll((all) =>
      all.map((line) => {
        const names = [...line.querySelectorAll('dd span')].map((name) => name.textContent)
        return `${line.querySelector('dt')!.textContent}: ${names.join(', ')}`
      }),
    )

async function passesChecks(page: Page, state: string) {
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState === 'finished'),
  )
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze()
  const found = violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')}`))
  expect.soft(found, state).toEqual([])
}

test('shows who made a film, leaves out missing roles, and closes every way', async ({
  game,
  page,
}) => {
  await finish(game, ['Harbor', 'Signal', 'Orchard'])
  await page.waitForTimeout(550)

  await test.step('every role, from a double tap', async () => {
    await row(page, 'Harbor 1993').dblclick()
    await expect(card(page)).toBeVisible()
    await expect(card(page)).toContainText('$5 million')
    await expect
      .poll(() => lines(page))
      .toEqual([
        'Director: Harbor Director',
        'Writers: Harbor Director, Harbor Writer',
        'Cinematographer: Harbor Cinematographer',
        'Composer: Harbor Composer',
        'Cast: Actor One, Actor Two, Actor Three, Actor Four, Actor Five, Actor Six',
      ])
    await passesChecks(page, 'film card')
    await game.tap('Close')
    await expect(card(page)).toHaveCount(0)
    await expect(row(page, 'Harbor 1993')).toBeFocused()
  })

  await test.step('missing roles and budget, closed from outside the card', async () => {
    await page.waitForTimeout(550)
    await row(page, 'Signal 2001').click()
    await expect.poll(() => lines(page)).toEqual(['Director: Signal Director'])
    await expect(card(page)).toContainText('Not reported')
    await page.waitForTimeout(550)
    await page.mouse.click(5, 5)
    await expect(card(page)).toHaveCount(0)
    await expect(row(page, 'Signal 2001')).toBeFocused()
  })

  await test.step('nobody listed, by keyboard', async () => {
    await page.waitForTimeout(550)
    await row(page, 'Orchard 2010').press('Enter')
    await expect(page.getByRole('heading', { name: 'Orchard 2010' })).toBeFocused()
    await expect(card(page)).toContainText("TMDB doesn't list who made this film.")
    await page.keyboard.press('Escape')
    await expect(card(page)).toHaveCount(0)
    await expect(row(page, 'Orchard 2010')).toBeFocused()
  })

  await test.step('the winner, from its poster', async () => {
    await page.waitForTimeout(550)
    await page.getByRole('button', { name: 'See who made it' }).click()
    await expect(page.getByRole('heading', { name: 'Harbor 1993' })).toBeFocused()
  })
})

test('credits that do not load can be tried again', async ({ game, page }) => {
  let down = true
  await page.route('**/api/films/*/credits', (route) =>
    down ? route.fulfill({ status: 500, json: {} }) : route.continue(),
  )
  await finish(game, ['Harbor', 'Signal', null])
  await page.waitForTimeout(550)
  await row(page, 'Harbor 1993').click()
  await expect(page.getByRole('alert')).toContainText("The cast and crew didn't load.")
  await passesChecks(page, 'film card that did not load')
  down = false
  await page.getByRole('button', { name: 'Try again' }).press('Enter')
  await expect(page.getByRole('heading', { name: 'Harbor 1993' })).toBeFocused()
  await expect(card(page)).toContainText('Harbor Composer')
})

test('a tall card scrolls on a small screen, with Close in reach', async ({ game, page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await finish(game, ['Harbor', 'Signal', null])
  await page.setViewportSize({ width: 320, height: 420 })
  await page.waitForTimeout(550)
  await row(page, 'Harbor 1993').click()
  await expect(card(page)).toContainText('Actor Six')
  await card(page).getByText('Actor Six').scrollIntoViewIfNeeded()
  await expect(card(page).getByText('Actor Six')).toBeInViewport()
  await expect(page.getByRole('button', { name: 'Close' })).toBeInViewport({ ratio: 1 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  const scroll = page.locator('.film-card__scroll')
  expect(await scroll.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
  // Nothing is squeezed to make the card fit.
  const ticket = card(page).locator('.ticket-stub')
  expect(await ticket.evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0)
})
