import { describe, expect, it } from 'vitest'
import { yearRange } from '#shared/utils/years'

describe('yearRange', () => {
  it('lists every year from start to end, inclusive', () => {
    expect(yearRange(1997, 2000)).toEqual([1997, 1998, 1999, 2000])
  })

  it('returns a single year when start and end match', () => {
    expect(yearRange(1984, 1984)).toEqual([1984])
  })

  it('rejects a range that runs backwards', () => {
    expect(() => yearRange(2001, 1999)).toThrow(RangeError)
  })

  it('rejects years that are not whole numbers', () => {
    expect(() => yearRange(1999.5, 2001)).toThrow(TypeError)
  })
})
