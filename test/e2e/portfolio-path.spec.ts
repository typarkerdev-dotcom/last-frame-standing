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
  await game.ticket.click()
  await expect(page).toHaveURL(`${HOME}/start`)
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
  // There's a run to go back to, so the title screen is skipped, also on a fresh load.
  await expect(page).toHaveURL(`${HOME}/start`)
  await page.goto('/last-frame-standing')
  await expect(page).toHaveURL(`${HOME}/start`)
  await expect(game.heading('Continue your run?')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Credits' })).toBeVisible()

  expect(strays).toEqual([])
  expect(failures).toEqual([])
})

test('the way back from a bad link leads to the game, not the portfolio', async ({
  game,
  page,
}) => {
  await page.goto('/last-frame-standing/no-such-page')
  await page.getByRole('link', { name: 'Back to the start' }).click()
  await expect(page).toHaveURL(`${HOME}/`)
  await expect(game.ticket).toBeVisible()
})
