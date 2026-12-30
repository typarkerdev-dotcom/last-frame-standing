import { describe, expect, it } from 'vitest'
import { formatBudget } from '../../shared/utils/budget'

describe('formatBudget', () => {
  it.each([
    [14_000_000, '$14 million'],
    [6_500_000, '$6.5 million'],
    [237_000_000, '$237 million'],
    [1_000_000, '$1 million'],
    [350_000, '$350,000'],
    [null, 'Not reported'],
  ])('shows %s as %s', (usd, text) => {
    expect(formatBudget(usd)).toBe(text)
  })
})
