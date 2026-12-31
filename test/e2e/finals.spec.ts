import { expect, test } from './game'

// The decade finals, the gauntlet, the bracket recap and the end-of-run screen.

test('plays a full run to the crowned film and the end-of-run screen', async ({ game, page }) => {
  test.slow()
  const favorite = 'Harbor 1988'

  await game.start(1988)
  await game.playYears([
    [1988, 'Harbor'],
    [1989, 'Lantern'],
    [1990, 'Comet'],
    [1991, null],
    [1992, 'Signal'],
    [1993, 'Orchard'],
    [2001, 'Harbor'],
    [2010, null],
  ])

  await test.step('decade finals', async () => {
    await expect(game.heading('PICK YOUR 1980s WINNER')).toBeVisible()
    await expect(game.status).toContainText('Decade final 1 of 2')
    await game.tapFilm(favorite)
    await expect(game.heading('PICK YOUR 1990s WINNER')).toBeVisible()
    await expect(
      page.getByRole('group', { name: 'Your films from the 1990s' }).getByRole('button'),
    ).toHaveCount(3)
    await game.tapFilm('Signal 1992')
  })

  await test.step('decade winners', async () => {
    await expect(page.getByRole('main').getByRole('listitem')).toContainText([
      favorite,
      'Signal 1992',
      'Harbor 2001',
    ])
    await expect(page.getByRole('main')).toContainText(
      'The 2000s had one keeper, so Harbor 2001 won without a pick. ' +
        'The 2010s had no keepers, so that decade was skipped.',
    )
    await game.tap('Start the gauntlet')
  })

  await test.step('gauntlet', async () => {
    // Six films: two byes, so two matches, then two semifinals, then the final.
    for (const caption of [
      'Round 1 · Quarterfinal 1 of 2',
      'Round 1 · Quarterfinal 2 of 2',
      'Round 2 · Semifinal 1 of 2',
      'Round 2 · Semifinal 2 of 2',
    ]) {
      await expect(game.finalsCaption).toHaveText(caption)
      const titles = await game.matchTitles()
      await game.tapFilm(titles.includes(favorite) ? favorite : titles[0]!)
    }
    await expect(game.heading('PICK THE LAST FRAME STANDING')).toBeVisible()
    await expect(game.film(favorite)).toContainText('1988 · 1980s winner')
    await game.tapFilm(favorite)
    await expect(game.reveal).toContainText('Last frame standing')
    await expect(game.reveal).toContainText(favorite)
    await game.endReveal()
  })

  await test.step('bracket recap', async () => {
    await expect(game.heading('THE GAUNTLET')).toBeVisible()
    await expect(page.getByRole('main')).toContainText(
      '6 keepers, 5 matches. 2 films had a bye in round 1.',
    )
    const final = page.locator('.recap__round--final')
    await expect(final.locator('.recap__champion')).toContainText(favorite)
    await expect(final.locator('.recap__film--won')).toContainText(favorite)
    await game.tap('See your run')
  })

  await test.step('end-of-run screen', async () => {
    await expect(page).toHaveURL('/your-run')
    await expect(game.heading("That's a wrap")).toBeVisible()
    await expect(page.getByText('8 years · 6 films kept · 2 skipped')).toBeVisible()
    await expect(page.locator('.wrap__winner')).toContainText(favorite)
    await expect(page.locator('.wrap__keepers').getByRole('listitem')).toContainText([
      /1988.*Harbor 1988/,
      /1989.*Lantern 1989/,
      /1990.*Comet 1990/,
      /1991.*Skipped/,
      /1992.*Signal 1992/,
      /1993.*Orchard 1993/,
      /2001.*Harbor 2001/,
      /2010.*Skipped/,
    ])
    await game.tap('Play again')
    await expect(game.heading('Set up your run')).toBeVisible()
  })
})

test('a refresh mid-gauntlet keeps the draw, the results and the current match', async ({
  game,
  page,
}) => {
  await game.start(1990)
  await game.playYears([
    [1990, 'Comet'],
    [1991, 'Comet'],
    [1992, 'Comet'],
    [1993, 'Comet'],
    [2001, null],
    [2010, null],
  ])
  await expect(game.heading('PICK YOUR 1990s WINNER')).toBeVisible()
  await game.tapFilm('Comet 1991')
  await game.tap('Start the gauntlet')

  await expect(game.finalsCaption).toHaveText('Round 1 · Semifinal 1 of 2')
  const first = await game.matchTitles()
  await game.tapFilm(first[1]!)
  await expect(game.finalsCaption).toHaveText('Round 1 · Semifinal 2 of 2')
  const second = await game.matchTitles()

  await page.reload()
  await expect(game.finalsCaption).toHaveText('Round 1 · Semifinal 2 of 2')
  expect(await game.matchTitles()).toEqual(second)

  // The first result is still there: its winner is in the final.
  await game.tapFilm(second[0]!)
  await expect(game.finalsCaption).toHaveText('The final')
  expect(await game.matchTitles()).toEqual([first[1], second[0]])
})

test('two keepers go straight to the final', async ({ game }) => {
  await game.start(2001)
  await game.playYears([
    [2001, 'Harbor'],
    [2010, 'Comet'],
  ])
  await game.tap('Start the gauntlet')
  await expect(game.heading('PICK THE LAST FRAME STANDING')).toBeVisible()
  expect((await game.matchTitles()).sort()).toEqual(['Comet 2010', 'Harbor 2001'])
})

test('an only keeper is crowned without a match', async ({ game, page }) => {
  await game.start(2010)
  await game.keep('Harbor 2010')
  await game.tap('Crown your film')
  await expect(page.getByText('One keeper, so no matches to play.')).toBeVisible()
  await game.tap('See your run')
  await expect(page.getByText('Your only keeper')).toBeVisible()
})

test('a run with nothing kept ends without a gauntlet', async ({ game }) => {
  await game.start(2010)
  await game.skip()
  await expect(game.heading("That's every year")).toBeVisible()
  await game.tap('Start a new run')
  await expect(game.heading('Set up your run')).toBeVisible()
})
