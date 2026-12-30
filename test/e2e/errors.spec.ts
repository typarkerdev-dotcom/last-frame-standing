import { expect, test } from './game'

test('films that take too long can be tried again, by keyboard', async ({ game, page }) => {
  let hang = true
  await page.route('**/api/shortlists/all-genres/1989', async (route) => {
    // Left unanswered, as on a dead connection.
    if (!hang) await route.continue()
  })
  await game.start(1988)
  await game.skip()

  const message = page.getByRole('alert')
  await expect(message).toContainText("The films for 1989 didn't load", { timeout: 15_000 })
  hang = false
  await page.getByRole('button', { name: 'Try again' }).press('Enter')
  await game.onYear(1989)
  await expect(message).toHaveCount(0)
  await expect(game.film('1989').first()).toBeVisible()
})

test('a year whose list is gone is left behind without counting as a skip', async ({
  game,
  page,
}) => {
  await page.route('**/api/shortlists/all-genres/1989', (route) =>
    route.fulfill({ status: 404, json: { statusCode: 404 } }),
  )
  await game.start(1988)
  await game.skip()
  await expect(page.getByRole('alert')).toContainText('1989 is no longer in it')
  await expect(page.getByRole('button', { name: 'Skip this year' })).toHaveCount(0)

  await page.waitForTimeout(550)
  await page.getByRole('button', { name: 'Move on' }).press('Enter')
  await game.onYear(1990)
  await expect(game.status).toContainText('Year 2 of')
  await expect(page.getByRole('button', { name: 'Undo 1988 skip' })).toBeVisible()
})

test("a bad link shows the game's own page, with a way back", async ({ game, page }) => {
  const response = await page.goto('/no-such-page')
  expect(response?.status()).toBe(404)
  await expect(game.heading('Page not found')).toBeVisible()
  await page.getByRole('link', { name: 'Back to the start' }).press('Enter')
  await expect(game.heading('Set up your run')).toBeVisible()
})

test('a crash in the browser is reported, with nothing about the player', async ({
  game,
  page,
}) => {
  const reports: string[] = []
  await page.route('http://127.0.0.1:4999/**', async (route) => {
    reports.push(route.request().postData() ?? '')
    await route.fulfill({ json: {} })
  })
  // A list the game can't read.
  await page.route('**/api/shortlists/all-genres/1989', (route) =>
    route.fulfill({ json: { films: null } }),
  )
  await game.start(1988)
  expect(reports).toEqual([])
  await game.skip()

  await expect.poll(() => reports.length).toBeGreaterThan(0)
  const report = reports.join('\n')
  expect(report).toContain('/play')
  expect(report).toContain('"exception"')
  expect(report).toContain('"infer_ip":"never"')
  expect(report).not.toMatch(/ip_address|"user"|"headers"|"cookies"|"breadcrumbs"|"type":"session"/)
})

test('Sentry stays out of the way until there is something to report', async ({ page }) => {
  const scripts: Promise<string>[] = []
  page.on('response', (response) => {
    if (response.url().endsWith('.js')) scripts.push(response.text())
  })
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
  await page.waitForTimeout(1000)
  // A setting only Sentry has. Not `toContain`, which would print every script.
  expect((await Promise.all(scripts)).some((script) => script.includes('infer_ip'))).toBe(false)
})
