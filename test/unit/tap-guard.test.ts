import { expect, it } from 'vitest'
import { createTapGuard } from '../../shared/utils/tap-guard'

it('takes one tap, then ignores more until the pause is over', () => {
  let time = 0
  const taps = createTapGuard(() => time)
  const tapAt = (ms: number) => {
    time = ms
    return taps.accept()
  }

  // Right after the screen opens, as when Play was double tapped.
  expect(tapAt(100)).toBe(false)
  expect(tapAt(1000)).toBe(true)
  expect(tapAt(1300)).toBe(false)
  // An ignored tap doesn't make the pause longer.
  expect(tapAt(1500)).toBe(true)

  // The screen changed by itself, so the pause starts again.
  time = 3000
  taps.pause()
  expect(tapAt(3300)).toBe(false)
  expect(tapAt(3500)).toBe(true)
})
