import type { Page } from '@playwright/test'
import { expect, test } from './game'

// The movie theater the game opens on.

/** How many lights are moving or changing right now. */
const moving = (page: Page) =>
  page.evaluate(
    () => document.getAnimations().filter(({ playState }) => playState === 'running').length,
  )

/** Two sets of stars, three searchlights and three sets of bulbs. */
const LIGHTS = 8

test('Get your ticket opens the start sheet, and Back returns to the theater', async ({
  game,
  page,
}) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Last Frame Standing')
  await expect(page.getByRole('button', { name: 'Pause lights' })).toBeVisible()
  await game.ticket.click()
  await expect(page).toHaveURL('/start')
  await expect(game.heading('Set up your run')).toBeFocused()
  await expect(game.ticket).toHaveCount(0)
  await page.goBack()
  await expect(game.heading('Last Frame Standing')).toBeFocused()
  await expect(game.ticket).toBeVisible()
})

test('a double tap on the ticket does not also press Play', async ({ game, page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Pause lights' })).toBeVisible()
  await game.ticket.dblclick({ delay: 60 })
  await expect(page.locator('.dissolve-leave-active')).toHaveCount(1)
  await expect(game.ticket).toHaveCount(0)
  await expect(page).toHaveURL('/start')
  await expect(game.heading('Set up your run')).toBeVisible()
})

test('works by keyboard, and zoomed in to 400%', async ({ game, page }) => {
  // What a 1280x1024 window has room for at that zoom.
  await page.setViewportSize({ width: 320, height: 256 })
  await page.goto('/')
  const pause = page.getByRole('button', { name: 'Pause lights' })
  await expect(pause).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.keyboard.press('Tab')
  await expect(game.ticket).toBeFocused()
  await expect(game.ticket).toBeInViewport({ ratio: 0.9 })
  await page.keyboard.press('Tab')
  await expect(pause).toBeFocused()
  await page.keyboard.press('Space')
  await expect(page.getByRole('button', { name: 'Lights on' })).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Enter')
  await expect(game.heading('Set up your run')).toBeFocused()
})

test('Pause lights stops everything, and Lights on starts it again', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Pause lights' }).click()
  await expect.poll(() => moving(page)).toBe(0)
  await page.getByRole('button', { name: 'Lights on' }).click()
  await expect.poll(() => moving(page)).toBe(LIGHTS)
})

test('nothing moves for a player who asked for reduced motion', async ({ game, page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await expect(game.ticket).toBeVisible()
  await expect(page.getByRole('button', { name: 'Pause lights' })).toBeHidden()
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
})

test('a player with a run to go back to never sees it', async ({ game, page }) => {
  await game.start(1990)
  await game.skip()
  await game.onYear(1991)

  // Without the game's own scripts, so only the check that runs before the page shows can do it.
  await page.route('**/_nuxt/**/*.js', (route) => route.abort())
  await page.goto('/')
  await expect(page).toHaveURL('/start')
  await page.unroute('**/_nuxt/**/*.js')

  // A run saved before the game kept that note.
  await page.evaluate(() => localStorage.removeItem('last-frame-standing:unfinished'))
  await page.goto('/')
  await expect(page).toHaveURL('/start')
  await expect(game.heading('Continue your run?')).toBeVisible()
})

test('a player whose run is over sees it again', async ({ game, page }) => {
  await game.start(2010)
  await game.keep('Harbor 2010')
  await game.tap('Crown your film')
  await game.tap('See your run')
  await expect(game.heading("That's a wrap")).toBeVisible()
  await page.goto('/')
  await expect(game.ticket).toBeVisible()
  await page.waitForLoadState('networkidle')
  await expect(page).toHaveURL('/')
})
