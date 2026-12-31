import { expect, test } from './game'

// The game under /last-frame-standing, as it runs on tylerparkerdev.com. Anything it
// asks for outside that path would reach the portfolio instead of the game.

const ORIGIN = 'http://127.0.0.1:4273'
const HOME = `${ORIGIN}/last-frame-standing`

test.use({ baseURL: ORIGIN })

test('everything the game loads and links to stays under its path', async ({ game, page }) => {
  const strays: string[] = []
  const failures: string[] = []
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (url.origin === ORIGIN && !url.pathname.startsWith('/last-frame-standing')) {
      strays.push(url.pathname)
    }
  })
  page.on('response', (response) => {
    if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`)
  })

  // Without a slash at the end, the way people type it.
  await page.goto('/last-frame-standing')
  await page.getByRole('radio', { name: 'All Genres' }).check()
  await page.getByLabel('Start year').selectOption('1992')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await game.onYear(1992)
  await expect(page).toHaveURL(`${HOME}/play`)
  await game.keep('Harbor 1992')
  await game.onYear(1993)
  await page.reload()
  await game.onYear(1993)

  await page.goto('/last-frame-standing/credits')
  const logo = page.getByAltText('TMDB', { exact: true }).first()
  await expect(logo).toBeVisible()
  expect(await logo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  await page.getByRole('link', { name: 'Back to the game' }).click()
  await expect(page).toHaveURL(`${HOME}/`)
  await expect(page.getByRole('link', { name: 'Credits' })).toBeVisible()

  expect(strays).toEqual([])
  expect(failures).toEqual([])
})

test('players can get back to the portfolio', async ({ game, page }) => {
  const portfolio = 'https://www.tylerparkerdev.com/'
  const inBar = page.getByRole('link', { name: 'Portfolio', exact: true })
  const inFooter = page.getByRole('link', { name: 'Tyler Parker’s portfolio' })

  await page.goto('/last-frame-standing')
  await expect(inBar).toHaveAttribute('href', portfolio)
  await expect(inBar).toBeInViewport()
  await expect(inFooter).toHaveAttribute('href', portfolio)

  // During a run it's in the footer only, clear of the game's own buttons.
  await page.getByLabel('Start year').selectOption('1992')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await game.onYear(1992)
  await expect(inBar).toHaveCount(0)
  await expect(inFooter).toHaveAttribute('href', portfolio)
})

test('the way back from a bad link leads to the game, not the portfolio', async ({
  game,
  page,
}) => {
  await page.goto('/last-frame-standing/no-such-page')
  await page.getByRole('link', { name: 'Back to the start' }).click()
  await expect(page).toHaveURL(`${HOME}/`)
  await expect(game.heading('Set up your run')).toBeVisible()
})
