import { describe, expect, it } from 'vitest'
import {
  createRun,
  currentYear,
  followingYear,
  keepFilm,
  leaveReveal,
  shuffle,
  skipYear,
  startYearFor,
  undoableYear,
  undoYear,
  type Film,
  type Track,
} from '../../shared/utils/run'

const track: Track = { slug: 'horror', name: 'Horror', years: [1990, 1992, 1993, 1994] }
const film = (year: number): Film => ({
  id: year,
  title: `Film ${year}`,
  year,
  director: null,
  posterPath: null,
  budgetUsd: null,
})

describe('startYearFor', () => {
  it('opens on 1992, as in the design', () => {
    expect(startYearFor(track)).toBe(1992)
  })

  it('keeps a chosen year the track has', () => {
    expect(startYearFor(track, 1990)).toBe(1990)
  })

  it('moves to the next year the track has', () => {
    expect(startYearFor(track, 1991)).toBe(1992)
  })

  it('falls back to the last year when nothing is later', () => {
    expect(startYearFor(track, 2020)).toBe(1994)
  })

  it('refuses a track with no years', () => {
    expect(() => startYearFor({ ...track, years: [] })).toThrow(RangeError)
  })
})

describe('createRun', () => {
  it('runs from the start year through the last year', () => {
    expect(createRun(track, 1992)).toEqual({
      track: { slug: 'horror', name: 'Horror' },
      years: [1992, 1993, 1994],
      yearIndex: 0,
      step: 'pick',
      keepers: [],
    })
  })

  it('passes over years the track leaves out', () => {
    expect(createRun(track, 1990).years).toEqual([1990, 1992, 1993, 1994])
  })

  it('refuses a year the database has no shortlist for', () => {
    expect(() => createRun(track, 1991)).toThrow(RangeError)
  })
})

describe('keeping and skipping', () => {
  it('records a kept film and shows it before the next year', () => {
    const kept = keepFilm(createRun(track, 1992), film(1992))
    expect(kept).toMatchObject({ step: 'kept', keepers: [film(1992)] })
    expect(currentYear(kept)).toBe(1992)

    const next = leaveReveal(kept)
    expect(next).toMatchObject({ step: 'pick', keepers: [film(1992)] })
    expect(currentYear(next)).toBe(1993)
  })

  it('skips to the next year with nothing kept', () => {
    const next = skipYear(createRun(track, 1992))
    expect(next).toMatchObject({ step: 'pick', keepers: [] })
    expect(currentYear(next)).toBe(1993)
  })

  it('finishes after the last year, kept or skipped', () => {
    const last = createRun(track, 1994)
    expect(followingYear(last)).toBeNull()
    expect(skipYear(last).step).toBe('finished')
    expect(leaveReveal(keepFilm(last, film(1994)))).toMatchObject({
      step: 'finished',
      keepers: [film(1994)],
    })
  })

  it('ignores a second Keep or a Skip once a film is kept', () => {
    const kept = keepFilm(createRun(track, 1992), film(1992))
    expect(keepFilm(kept, film(1992))).toBe(kept)
    expect(skipYear(kept)).toBe(kept)
  })

  it('refuses a film from another year', () => {
    expect(() => keepFilm(createRun(track, 1992), film(1993))).toThrow(RangeError)
  })
})

describe('shuffle', () => {
  it('keeps every item and leaves the original alone', () => {
    const items = [1, 2, 3, 4, 5, 6]
    expect(shuffle(items).sort()).toEqual(items)
    expect(items).toEqual([1, 2, 3, 4, 5, 6])
  })

  it('follows the random numbers it is given', () => {
    expect(shuffle([1, 2, 3], () => 0)).toEqual([2, 3, 1])
  })
})

describe('undoing a year', () => {
  const kept1992 = leaveReveal(keepFilm(createRun(track, 1992), film(1992)))

  it('returns to the year of the pick, with the film taken back', () => {
    expect(undoableYear(kept1992)).toEqual({ year: 1992, move: 'pick' })
    expect(undoYear(kept1992)).toEqual(createRun(track, 1992))
  })

  it('returns to a skipped year, with the films from before it kept', () => {
    const skipped1993 = skipYear(kept1992)
    expect(undoableYear(skipped1993)).toEqual({ year: 1993, move: 'skip' })
    expect(undoYear(skipped1993)).toEqual(kept1992)
  })

  it('goes all the way back, one year at a time', () => {
    const run = skipYear(skipYear(kept1992))
    expect(run.step).toBe('finished')
    expect(undoYear(undoYear(undoYear(run)))).toEqual(createRun(track, 1992))
  })

  it('works after the last year', () => {
    const start = createRun(track, 1994)
    expect(undoYear(leaveReveal(keepFilm(start, film(1994))))).toEqual(start)
    expect(undoYear(skipYear(start))).toEqual(start)
  })

  it('offers nothing on the first year or during a reveal', () => {
    const start = createRun(track, 1992)
    for (const run of [start, keepFilm(start, film(1992))]) {
      expect(undoableYear(run)).toBeNull()
      expect(undoYear(run)).toBe(run)
    }
  })
})
