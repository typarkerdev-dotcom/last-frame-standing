import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Game } from './game'

// The animated tutorial that a new player gets between Play and their first run.

test.use({ seenTutorial: false })

const STEPS = ['Keep one film a year', 'Pick each decade’s winner', 'Crown one winner'] as const

async function pressPlay(game: Game) {
  await game.page.goto('/start')
  await game.page.getByLabel('Start year').selectOption('1993')
  await game.page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(game.heading(STEPS[0])).toBeFocused()
}

test('plays before the first run, then leads into it', async ({ game, page }) => {
  await pressPlay(game)
  await game.tap('Next')
  await expect(game.heading(STEPS[1])).toBeFocused()
  await game.tap('Next')
  await expect(game.heading(STEPS[2])).toBeFocused()
  await expect(page.getByRole('button', { name: 'Skip tutorial' })).toHaveCount(0)
  await game.tap('Start your run')
  await game.onYear(1993)
})

test('can be skipped, and does not come back for the next run', async ({ game, page }) => {
  await pressPlay(game)
  await game.tap('Skip tutorial')
  await game.onYear(1993)

  await page.goto('/start')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await game.onYear(1992)
})

test('skipping works from the second step too', async ({ game }) => {
  await pressPlay(game)
  await game.tap('Next')
  await expect(game.heading(STEPS[1])).toBeVisible()
  await game.tap('Skip tutorial')
  await game.onYear(1993)
})

test('a double tap on Play does not skip a step', async ({ game, page }) => {
  await page.goto('/start')
  await page.getByRole('button', { name: 'Play', exact: true }).dblclick()
  await page.waitForTimeout(300)
  await expect(game.heading(STEPS[0])).toBeVisible()
})

test('leaving it early brings it back, because no run began', async ({ game, page }) => {
  await pressPlay(game)
  await page.reload()
  await expect(game.heading('Set up your run')).toBeVisible()
  await pressPlay(game)
})

test('a player already in a run can open it from the top bar and lose nothing', async ({
  game,
  page,
}) => {
  await pressPlay(game)
  await game.tap('Skip tutorial')
  await game.onYear(1993)
  await game.skip()
  await game.onYear(2001)
  const titles = () => page.locator('.pick__film .poster-card__title').allTextContents()
  await expect(page.locator('.pick__film')).toHaveCount(5)
  const before = await titles()
  const saved = () => page.evaluate(() => localStorage.getItem('last-frame-standing:run'))
  const run = await saved()

  const help = page.getByRole('button', { name: 'How to play' })
  await help.click()
  await expect(game.heading(STEPS[0])).toBeFocused()
  await game.tap('Next')
  await game.tap('Next')
  await page.waitForTimeout(550)
  // Skip this year is right under Done.
  await page.getByRole('button', { name: 'Done', exact: true }).dblclick()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await game.onYear(2001)
  expect(await titles()).toEqual(before)

  await help.click()
  await game.tap('Close')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.waitForTimeout(550)
  await help.click()
  await expect(game.heading(STEPS[0])).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(help).toBeFocused()
  await game.onYear(2001)
  expect(await saved()).toBe(run)
  await game.skip()
  await game.onYear(2010)
})

test('How to play goes back to the choices made on the start sheet', async ({ game, page }) => {
  await page.goto('/start')
  await page.getByRole('radio', { name: 'Horror' }).check()
  await game.tap('How to play')
  await expect(game.heading(STEPS[0])).toBeFocused()
  await game.tap('Next')
  await game.tap('Next')
  await game.tap('Watch again')
  await expect(game.heading(STEPS[0])).toBeFocused()
  await game.tap('Next')
  await game.tap('Next')
  await game.tap('Done')
  await expect(game.heading('Set up your run')).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Horror' })).toBeChecked()
})

test('starting over keeps the old run until the tutorial is done', async ({ game, page }) => {
  await pressPlay(game)
  await game.tap('Skip tutorial')
  await game.onYear(1993)
  await game.skip()
  await game.onYear(2001)
  await page.evaluate(() => localStorage.removeItem('last-frame-standing:tutorial'))
  await page.goto('/start')
  await game.tap('Start over')
  await game.tap('Play')
  await expect(game.heading(STEPS[0])).toBeVisible()
  await page.reload()
  await expect(game.heading('Continue your run?')).toBeVisible()
})

for (const [i, heading] of STEPS.entries()) {
  test(`step ${i + 1} plays to its end in 5 seconds and passes the automatic checks`, async ({
    game,
    page,
  }) => {
    await pressPlay(game)
    for (const next of STEPS.slice(1, i + 1)) {
      await game.tap('Next')
      await expect(game.heading(next)).toBeVisible()
    }
    // Let the whole step play, then see that nothing is still moving.
    await page.waitForTimeout(5000)
    const moving = await page.evaluate(
      () => document.getAnimations().filter((a) => a.playState === 'running').length,
    )
    expect.soft(moving, heading).toBe(0)
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
      .analyze()
    const found = violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')}`))
    expect.soft(found, heading).toEqual([])
    if (i === STEPS.length - 1) await expect(page.locator('.tutorial__crown')).toBeVisible()
  })
}

test('with reduced motion, each step opens on its last picture', async ({ game, page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await pressPlay(game)
  await expect(page.locator('.tutorial__kept')).toHaveCount(2, { timeout: 500 })
  await expect(page.locator('.tutorial__pointer')).toHaveCount(0)
  await game.tap('Next')
  await expect(page.locator('.tutorial__decade')).toHaveCount(3, { timeout: 500 })
  await game.tap('Next')
  await expect(page.locator('.tutorial__crown')).toBeVisible({ timeout: 500 })
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
})

test('fits a screen zoomed in to 400%', async ({ game, page }) => {
  await page.setViewportSize({ width: 320, height: 256 })
  await pressPlay(game)
  for (const name of ['Next', 'Next', 'Start your run']) {
    const width = await page.evaluate(() => document.documentElement.scrollWidth)
    expect.soft(width, name).toBeLessThanOrEqual(320)
    await game.tap(name)
  }
  await game.onYear(1993)
})
