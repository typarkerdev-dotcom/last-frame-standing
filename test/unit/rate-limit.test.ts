import { expect, it } from 'vitest'
import { createRateLimiter } from '../../server/utils/rate-limit'

it('lets a visitor reach the limit, then says how long to wait', () => {
  const limiter = createRateLimiter({ limit: 2, windowMs: 60_000 })
  expect(limiter.hit('a', 0)).toBe(0)
  expect(limiter.hit('a', 1_000)).toBe(0)
  expect(limiter.hit('a', 15_000)).toBe(45)
})

it('counts each visitor on their own', () => {
  const limiter = createRateLimiter({ limit: 1, windowMs: 60_000 })
  expect(limiter.hit('a', 0)).toBe(0)
  expect(limiter.hit('b', 0)).toBe(0)
})

it('starts again when the window ends', () => {
  const limiter = createRateLimiter({ limit: 1, windowMs: 60_000 })
  limiter.hit('a', 0)
  expect(limiter.hit('a', 59_999)).toBeGreaterThan(0)
  expect(limiter.hit('a', 60_000)).toBe(0)
})

it('forgets the oldest visitors when too many arrive at once', () => {
  const limiter = createRateLimiter({ limit: 1, windowMs: 60_000 })
  for (let i = 0; i <= 10_000; i++) limiter.hit(`visitor ${i}`, 0)
  expect(limiter.hit('visitor 0', 1)).toBe(0)
  expect(limiter.hit('visitor 10000', 1)).toBeGreaterThan(0)
})
