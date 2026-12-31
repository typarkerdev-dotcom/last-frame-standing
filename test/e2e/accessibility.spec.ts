import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from './game'

/** Every automatic check axe has for WCAG 2.2 A and AA, plus its own best practices. */
async function scan(page: Page, screen: string) {
  // Colors are only right once everything has faded in.
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState === 'finished'),
  )
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze()
  const found = violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')}`))
  expect.soft(found, screen).toEqual([])
}

test('every screen outside a run passes the automatic checks', async ({ game, page }) => {
  await page.goto('/')
  await scan(page, 'start sheet')
  await page.goto('/credits')
  await scan(page, 'credits')
  await page.goto('/numbers')
  await expect(game.heading('Where players leave')).toBeVisible()
  await scan(page, 'play numbers')
  await page.goto('/no-such-page')
  await scan(page, 'bad link')
})

test('every screen up to the decade winners passes the automatic checks', async ({
  game,
  page,
}) => {
  await game.start(1988)
  await scan(page, 'pick screen')
  await game.keep('Harbor 1988')
  await page.goto('/')
  await expect(game.heading('Continue your run?')).toBeVisible()
  await scan(page, 'continue')
  await game.tap('Continue')
  await game.playYears([
    [1989, 'Lantern'],
    [1990, 'Comet'],
    [1991, 'Comet'],
    [1992, 'Signal'],
    [1993, 'Orchard'],
    [2001, 'Harbor'],
    [2010, null],
  ])
  await expect(game.heading('PICK YOUR 1980s WINNER')).toBeVisible()
  await scan(page, 'decade final')
  await game.tapFilm('Harbor 1988')
  await expect(game.heading('PICK YOUR 1990s WINNER')).toBeVisible()
  await game.tapFilm('Signal 1992')
  await expect(page.getByRole('button', { name: 'Start the gauntlet' })).toBeVisible()
  await scan(page, 'decade winners')
})

test('every screen from the gauntlet on passes the automatic checks', async ({ game, page }) => {
  // Five keepers and a skipped year, so the bracket has byes and the last screen has a gap.
  await game.start(1990)
  await game.playYears([
    [1990, 'Comet'],
    [1991, 'Comet'],
    [1992, 'Signal'],
    [1993, 'Orchard'],
    [2001, 'Harbor'],
    [2010, null],
  ])
  await expect(game.heading('PICK YOUR 1990s WINNER')).toBeVisible()
  await game.tapFilm('Signal 1992')
  await game.tap('Start the gauntlet')
  await expect(game.heading('WHICH FILM GOES ON?')).toBeVisible()
  await scan(page, 'head to head')
  while (!(await game.heading('PICK THE LAST FRAME STANDING').isVisible())) {
    const caption = await game.finalsCaption.textContent()
    await game.tapFilm((await game.matchTitles())[0]!)
    await expect(game.finalsCaption).not.toHaveText(caption!)
  }
  await scan(page, 'the final')
  await game.tapFilm((await game.matchTitles())[0]!)
  await game.endReveal()
  await scan(page, 'bracket')
  await game.tap('See your run')
  await expect(game.heading("That's a wrap")).toBeVisible()
  await expect(game.heading('What your films share')).toBeVisible()
  // Tall enough to show it all. The buttons stay at the bottom of the screen, and a film
  // that has scrolled halfway under them would count as too small to tap.
  await page.setViewportSize({ width: page.viewportSize()!.width, height: 2000 })
  await scan(page, 'end of run')
})

/** The new screen's heading has the keyboard, and passes on what the last move did. */
async function heard(page: Page, heading: string, description: string | RegExp) {
  const target = page.getByRole('heading', { name: heading, exact: true })
  await expect(target).toBeFocused()
  await expect(target).toHaveAccessibleDescription(description)
}

/** Tabs to a button, as a player with no mouse would, and presses it. */
async function press(page: Page, name: string | RegExp, key = 'Enter') {
  const button = page.getByRole('button', { name }).first()
  await page.waitForTimeout(550)
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab')
    if (await button.evaluate((el) => el === document.activeElement)) break
  }
  await expect(button).toBeFocused()
  await expect(button).toBeInViewport({ ratio: 0.99 })
  await page.keyboard.press(key)
}

test('a run plays by keyboard alone, and each screen says what the last move did', async ({
  game,
  page,
}) => {
  await game.start(1993)
  await heard(page, 'Pick your 1993 film', /a poster to keep it, or skip the year\.$/)

  await press(page, 'Harbor 1993')
  const news = page.locator('.sr-only[aria-live]').filter({ hasText: 'Harbor 1993' })
  await expect(news).toHaveText('You kept Harbor 1993.')
  await heard(
    page,
    'Pick your 2001 film',
    /^Harbor 1993, directed by Harbor Director\. Budget: \$5 million\./,
  )

  await press(page, 'Skip this year', 'Space')
  await heard(page, 'Pick your 2010 film', /^2001 skipped\./)
  await press(page, 'Undo 2001 skip')
  await heard(page, 'Pick your 2001 film', /^2001 skip undone\./)
  await press(page, 'Signal 2001')
  await heard(page, 'Pick your 2010 film', /Budget: Not reported\./)
  await press(page, 'Skip this year')

  await heard(page, 'Decade finals WINNERS', /^2010 skipped\. Your decade winners\./)
  await press(page, 'Start the gauntlet')
  await heard(page, 'PICK THE LAST FRAME STANDING', /The final (Tap|Click) a poster to crown it$/)
  await press(page, 'Harbor 1993')
  await expect(news).toHaveText('Harbor 1993 is your last frame standing.')
  await heard(page, 'THE GAUNTLET', /^Harbor 1993 is your last frame standing\./)
  await press(page, 'See your run')
  await heard(page, "That's a wrap", '3 years · 2 films kept · 1 skipped')
  await press(page, 'Play again')
  await expect(game.heading('Set up your run')).toBeFocused()
})

test('a run with nothing kept still moves the keyboard to its last screen', async ({
  game,
  page,
}) => {
  await game.start(2010)
  await press(page, 'Skip this year')
  await heard(page, "That's every year", /^2010 skipped\. You didn't keep any films/)
})

test('nothing moves for a player who asked for reduced motion', async ({ game, page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    const moved = new Set<string>()
    Object.assign(window, { moved })
    const look = () => {
      for (const { effect } of document.getAnimations()) {
        if (!(effect instanceof KeyframeEffect)) continue
        const moves = effect
          .getKeyframes()
          .some((k) => ['transform', 'translate', 'scale', 'rotate', 'width'].some((p) => p in k))
        if (moves) moved.add(effect.target?.className ?? '')
      }
      requestAnimationFrame(look)
    }
    look()
  })
  await game.start(1993)
  await game.playYears([
    [1993, 'Harbor'],
    [2001, 'Harbor'],
    [2010, 'Harbor'],
  ])
  await game.tap('Start the gauntlet')
  await game.tapFilm((await game.matchTitles())[0]!)
  await expect(game.heading('PICK THE LAST FRAME STANDING')).toBeVisible()
  await game.tapFilm((await game.matchTitles())[0]!)
  await game.endReveal()
  await game.tap('See your run')
  await expect(game.heading("That's a wrap")).toBeVisible()
  await page.waitForTimeout(500)
  const moved = await page.evaluate(() => [...(window as unknown as { moved: Set<string> }).moved])
  expect(moved).toEqual([])
})

test('the game still works zoomed in to 400%', async ({ game, page }) => {
  // What a 1280x1024 window has room for at that zoom.
  await page.setViewportSize({ width: 320, height: 256 })
  const fits = async (screen: string) =>
    expect
      .soft(await page.evaluate(() => document.documentElement.scrollWidth), screen)
      .toBeLessThanOrEqual(320)

  await game.start(1993)
  await fits('pick screen')
  await press(page, 'Harbor 1993')
  await game.onYear(2001)
  await press(page, 'Harbor 2001')
  await game.onYear(2010)
  await press(page, 'Harbor 2010')
  await expect(game.heading('Decade finals WINNERS')).toBeFocused()
  await fits('decade winners')
  await press(page, 'Start the gauntlet')
  await expect(game.heading('WHICH FILM GOES ON?')).toBeVisible()
  await fits('head to head')
  const poster = await game.matchFilms.first().locator('.poster-card__case').boundingBox()
  expect(poster?.width).toBeGreaterThan(100)
  await press(page, /Harbor/)
  await expect(game.heading('PICK THE LAST FRAME STANDING')).toBeVisible()
  await fits('the final')
})
