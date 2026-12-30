import { afterAll, describe, expect, it, vi } from 'vitest'
import {
  createRun,
  currentYear,
  dropYear,
  followingYear,
  keepFilm,
  leaveReveal,
  leftOutLine,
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

// A run records when it started, so runs made in one test must share a time to be equal.
const NOW = Date.parse('2026-12-30T12:00:00Z')
vi.setSystemTime(NOW)
afterAll(() => vi.useRealTimers())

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
      startedAt: NOW,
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

describe('a year whose shortlist is gone', () => {
  it('is dropped from the run, not skipped', () => {
    const run = dropYear(skipYear(createRun(track, 1992)))
    expect(run).toMatchObject({ years: [1992, 1994], step: 'pick', keepers: [] })
    expect(currentYear(run)).toBe(1994)
    expect(undoableYear(run)).toEqual({ year: 1992, move: 'skip' })
  })

  it('finishes the run when it was the last year', () => {
    const kept = leaveReveal(keepFilm(createRun(track, 1993), film(1993)))
    const run = dropYear(kept)
    expect(run).toMatchObject({ years: [1993], step: 'finished', keepers: [film(1993)] })
    expect(undoYear(run)).toEqual({ ...createRun(track, 1993), years: [1993] })
  })

  it('finishes with nothing to undo when it was the only year', () => {
    const run = dropYear(createRun(track, 1994))
    expect(run).toMatchObject({ years: [], step: 'finished', keepers: [] })
    expect(undoableYear(run)).toBeNull()
  })

  it("can't be dropped once a film is kept from it", () => {
    const kept = keepFilm(createRun(track, 1992), film(1992))
    expect(dropYear(kept)).toBe(kept)
  })
})

describe('leftOutLine', () => {
  const lineAt = (years: number[], name = 'Horror') =>
    leftOutLine(skipYear(createRun({ slug: name.toLowerCase(), name, years }, years[0]!)))

  it('names a year the track passes over', () => {
    expect(lineAt([1990, 1992])).toBe('1991 is left out: too few Horror films.')
  })

  it('names several years in a row', () => {
    expect(lineAt([1990, 1993])).toBe('1991 and 1992 are left out: too few Horror films.')
    expect(lineAt([1990, 1995])).toBe('1991 to 1994 are left out: too few Horror films.')
  })

  it("doesn't name All Genres as a genre", () => {
    const run = createRun({ slug: 'all-genres', name: 'All Genres', years: [1990, 1992] }, 1990)
    expect(leftOutLine(skipYear(run))).toBe('1991 is left out: too few films.')
  })

  it('says nothing when no year is missing, or on the first year', () => {
    expect(lineAt([1990, 1991])).toBeNull()
    expect(leftOutLine(createRun(track, 1992))).toBeNull()
  })
})
