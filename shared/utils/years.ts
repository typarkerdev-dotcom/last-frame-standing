/**
 * Every year from `start` to `end`, inclusive, in order.
 * A run of the game walks through a range like this one year at a time.
 */
export function yearRange(start: number, end: number): number[] {
  if (!Number.isInteger(start) || !Number.isInteger(end)) {
    throw new TypeError('yearRange expects whole years')
  }
  if (end < start) {
    throw new RangeError('yearRange expects end to be on or after start')
  }
  return Array.from({ length: end - start + 1 }, (_, i) => start + i)
}
