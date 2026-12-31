import { expect, test } from './game'

const KEY = 'last-frame-standing:run'

test('a run outlasts its tab, and the start sheet offers to continue it', async ({
  context,
  game,
  page,
}) => {
  await game.start(1988)
  await game.skip()
  await game.onYear(1989)
  await page.close()

  const tab = await context.newPage()
  await tab.goto('/start')
  await expect(tab.getByRole('heading', { name: 'Continue your run?' })).toBeVisible()
  await tab.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(tab.getByRole('heading', { name: 'Pick your 1989 film' })).toBeVisible()
})

test('starting over keeps the old run until a new one begins', async ({ game, page }) => {
  await game.start(1988)
  await game.skip()
  await game.onYear(1989)

  await page.goto('/start')
  await game.tap('Start over')
  await expect(game.heading('Set up your run')).toBeFocused()

  await page.reload()
  await game.tap('Start over')
  await game.tap('Play')
  await game.onYear(1992)
  await page.reload()
  await game.onYear(1992)
})

test('a run with nothing done yet is not offered', async ({ game, page }) => {
  await game.start(1988)
  await page.goto('/start')
  await expect(game.heading('Set up your run')).toBeVisible()
  await page.waitForLoadState('networkidle')
  await expect(game.heading('Continue your run?')).toHaveCount(0)
})

test('a saved run that is damaged gives a fresh start sheet that says so', async ({
  game,
  page,
}) => {
  await page.goto('/start')
  await page.waitForLoadState('networkidle')
  await page.evaluate((key) => localStorage.setItem(key, '{"version":2,"run":{}}'), KEY)
  await page.goto('/play')
  await expect(page).toHaveURL('/start')
  await expect(page.getByText("Your last run can't be reopened")).toBeVisible()
  await game.start(1988)
})

test('the pick screen names the track and the years left out of it', async ({ game, page }) => {
  await game.start(1990, 'Horror')
  await expect(game.status).toContainText('Horror')
  await expect(page.getByText('left out')).toHaveCount(0)
  await game.skip()
  await game.onYear(1992)
  await expect(page.getByText('1991 is left out: too few Horror films.')).toBeVisible()
})
