import { expect, test, type Game } from './game'

// "What your films share", on the end-of-run screen.

/** Plays 1993 to 2010, keeping these films, up to the bracket. */
async function crown({ game }: { game: Game }, names: (string | null)[]) {
  await game.start(1993)
  await game.playYears([1993, 2001, 2010].map((year, i) => [year, names[i]!]))
  await game.tap('Start the gauntlet')
  const recap = game.heading('THE GAUNTLET')
  while (!(await recap.isVisible())) {
    const caption = await game.finalsCaption.textContent()
    await game.tapFilm((await game.matchTitles())[0]!)
    if (caption?.includes('The final')) await game.endReveal()
    else await expect(game.finalsCaption).not.toHaveText(caption!)
  }
}

test('names someone with different jobs on two films, and opens those films', async ({
  game,
  page,
}) => {
  await crown({ game }, ['Harbor', 'Lantern', 'Signal'])
  await game.tap('See your run')
  const shared = page.locator('.shared')
  await expect(shared).toContainText('The person behind two of your films.')
  await expect(shared.locator('.shared__person')).toHaveCount(1)
  await expect(shared.getByRole('heading', { name: 'Harbor Director' })).toBeVisible()
  await expect(shared).toContainText('Director, writer and actor · 2 of your films')
  await expect(shared.getByRole('button')).toHaveText([
    /Harbor 1993\s*1993 · Director and writer/,
    /Lantern 2001\s*2001 · Actor/,
  ])

  await page.waitForTimeout(550)
  const film = shared.getByRole('button', { name: 'Lantern 2001' })
  await film.click()
  await expect(page.getByRole('heading', { name: 'Lantern 2001' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(film).toBeFocused()
})

test('stops at three people, on a narrow phone too', async ({ game, page }) => {
  await crown({ game }, ['Harbor', 'Harbor', 'Signal'])
  await game.tap('See your run')
  await expect(page.locator('.shared__name')).toHaveText([
    'Harbor Director',
    'Actor One',
    'Actor Three',
  ])
  await expect(page.locator('.shared')).toContainText(
    'The people behind two or more of your films.',
  )
  await page.setViewportSize({ width: 320, height: 568 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('leaves the section out when nobody is shared, or it does not load', async ({
  game,
  page,
}) => {
  await crown({ game }, ['Harbor', 'Signal', 'Orchard'])
  const answer = page.waitForResponse('**/api/shared-people*')
  await page.reload()
  expect(await (await answer).json()).toEqual([])
  await game.tap('See your run')
  await expect(game.heading('Your keepers')).toBeVisible()
  await expect(game.heading('What your films share')).toHaveCount(0)

  await page.route('**/api/shared-people*', (route) => route.fulfill({ status: 500, json: {} }))
  const failure = page.waitForResponse('**/api/shared-people*')
  await page.reload()
  await failure
  await expect(game.heading('Your keepers')).toBeVisible()
  await expect(game.heading('What your films share')).toHaveCount(0)
})
