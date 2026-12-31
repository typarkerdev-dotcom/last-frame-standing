import { expect, test } from './game'

// Start a run, keep or skip each year, see the reveal, take a move back.

test('starts a run on the chosen track and year', async ({ game, page }) => {
  await game.start(1990, 'Horror')
  await expect(page).toHaveURL('/play')
  await expect(game.status).toContainText('Year 1 of 2')
  await expect(
    page.getByRole('group', { name: 'Films from 1990' }).getByRole('button'),
  ).toHaveCount(5)
})

test('offers only the years the track has', async ({ page }) => {
  await page.goto('/start')
  const years = page.getByLabel('Start year').getByRole('option')
  await expect(years).toHaveCount(8)
  await page.getByRole('radio', { name: 'Horror' }).check()
  await expect(years).toHaveText(['1990', '1992'])
})

test('sends a player with no run to the title screen', async ({ game, page }) => {
  await page.goto('/play')
  await expect(page).toHaveURL('/')
  await expect(game.ticket).toBeVisible()
  await page.goto('/your-run')
  await expect(page).toHaveURL('/')
  await expect(game.ticket).toBeVisible()
})

test('one tap keeps a film, reveals it, then moves to the next year by itself', async ({
  game,
}) => {
  await game.start(1992)
  await game.tapFilm('Harbor 1992')
  await expect(game.reveal).toContainText('Directed by Harbor Director')
  await expect(game.reveal).toContainText('$5 million')
  await game.onYear(1993)
})

test('the budget stays hidden until the pick', async ({ game, page }) => {
  await game.start(1992)
  await expect(game.film('Harbor 1992')).toBeVisible()
  await expect(page.getByText('$5 million')).toHaveCount(0)
})

test('says so when a film has no budget', async ({ game }) => {
  await game.start(1992)
  await game.tapFilm('Signal 1992')
  await expect(game.reveal).toContainText('Not reported')
  await game.onYear(1993)
})

test('reveals a film with no poster or director by its title', async ({ game }) => {
  await game.start(1992)
  await game.tapFilm('Orchard 1992')
  await expect(game.reveal).toContainText('Orchard 1992')
  await expect(game.reveal).not.toContainText('Directed by')
  await game.onYear(1993)
})

test('a double tap keeps one film and still shows its reveal', async ({ game, page }) => {
  await game.start(1992)
  await page.waitForTimeout(550)
  await game.film('Harbor 1992').dblclick()
  // If the second tap had ended the reveal, it would be gone by now.
  await page.waitForTimeout(800)
  await expect(game.reveal).toBeVisible()
  await game.onYear(1993)
  await expect(page.getByRole('button', { name: 'Undo 1992 pick' })).toBeVisible()
})

test('skips a year', async ({ game }) => {
  await game.start(1992)
  await game.skip()
  await game.onYear(1993)
  await expect(game.status).toContainText('Year 2 of 4')
})

test('undo takes back a skip, then a pick', async ({ game, page }) => {
  await game.start(1990)
  await expect(page.getByRole('button', { name: /^Undo/ })).toHaveCount(0)
  await game.keep('Comet 1990')
  await game.onYear(1991)
  await game.skip()
  await game.onYear(1992)
  await game.tap('Undo 1991 skip')
  await game.onYear(1991)
  await game.tap('Undo 1990 pick')
  await game.onYear(1990)
})

test('an undone pick is out of the run', async ({ game, page }) => {
  await game.start(2010)
  await game.keep('Harbor 2010')
  await game.tap('Undo 2010 pick')
  await game.onYear(2010)
  await game.keep('Comet 2010')
  await game.tap('Crown your film')
  await game.tap('See your run')
  await expect(page.getByText('1 year · 1 film kept · none skipped')).toBeVisible()
  await expect(page.locator('.wrap__winner')).toContainText('Comet 2010')
})

test('a refresh keeps the place in the years', async ({ game, page }) => {
  await game.start(1990)
  await game.keep('Comet 1990')
  await game.onYear(1991)
  await page.reload()
  await game.onYear(1991)
  await expect(page.getByRole('button', { name: 'Undo 1990 pick' })).toBeVisible()
})

test("the next year's films and posters load while the player is still choosing", async ({
  game,
  page,
}) => {
  const asked: string[] = []
  page.on('request', (request) => asked.push(request.url()))
  await game.start(1992)
  await expect.poll(() => asked.join()).toContain('harbor-1993.jpg')

  // Nothing more to ask for, so the year shows even if the connection goes.
  await page.route('**/api/shortlists/**', (route) => route.abort())
  await game.skip()
  await expect(game.film('Harbor 1993')).toBeVisible()
  expect(asked.filter((url) => url.endsWith('/all-genres/1993'))).toHaveLength(1)
})

test('the first year loads while the player sets up the run', async ({ page }) => {
  const asked: string[] = []
  page.on('request', (request) => asked.push(request.url()))
  await page.goto('/start')
  await page.getByLabel('Start year').selectOption('1990')
  await expect.poll(() => asked.join()).toContain('harbor-1990.jpg')
})

test('choices made before the page is ready still count', async ({ game, page }) => {
  // A slow connection: the page shows, but none of its scripts have come yet.
  let arrive = () => {}
  const scripts = new Promise<void>((resolve) => (arrive = resolve))
  await page.route('**/_nuxt/**/*.js', async (route) => {
    await scripts
    await route.continue()
  })
  await page.goto('/start', { waitUntil: 'commit' })
  await page.getByRole('radio', { name: 'Horror' }).check()
  await page.getByLabel('Start year').selectOption('1990')
  const play = page.getByRole('button', { name: 'Play', exact: true })
  // Pressing it now would only load the page again.
  await expect(play).toBeDisabled()

  arrive()
  await play.click()
  await game.onYear(1990)
  await expect(page.locator('.game-shell')).toContainText('Horror')
})
