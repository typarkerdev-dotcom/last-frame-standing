// The rules of one run: which years it walks through, and what happens on Keep
// and Skip. Plain functions that return a new run, so they're easy to test.
import type { Finals } from './finals.ts'
import type { Signal } from './signals.ts'

/** A genre track and the years the database has a shortlist for, oldest first. */
export interface Track {
  slug: string
  name: string
  years: number[]
}

/** One film on a shortlist. */
export interface Film {
  id: number
  title: string
  year: number
  director: string | null
  /** TMDB poster path, e.g. "/abc123.jpg". See shared/utils/posters.ts. */
  posterPath: string | null
  /** In US dollars, or null when TMDB doesn't know it. Shown only after the pick. */
  budgetUsd: number | null
}

export interface Shortlist {
  track: string
  year: number
  films: Film[]
}

export interface Run {
  track: { slug: string; name: string }
  /** Every year of this run, oldest first. */
  years: number[]
  /** Position in `years`. */
  yearIndex: number
  /** `pick` chooses a film, `kept` shows the film just kept, `finished` is after the last year. */
  step: 'pick' | 'kept' | 'finished'
  /** The films kept so far, oldest first. A skipped year has none. */
  keepers: Film[]
  /** When Play was pressed, in milliseconds. See the age limit in saved-run.ts. */
  startedAt: number
  /** The decade finals and gauntlet, once they've begun. See finals.ts. */
  finals?: Finals
  /** What this run has added to the play counts, so nothing is counted twice. See signals.ts. */
  counted?: Signal[]
}

/** The slug for the track that isn't limited to one genre. */
export const ALL_GENRES = 'all-genres'

/** The start year the design opens on. */
const SUGGESTED_START_YEAR = 1992

/**
 * The year to show in the start year field for a track: the one already chosen
 * if the track has it, otherwise the next year it does have.
 */
export function startYearFor(track: Track, chosen: number = SUGGESTED_START_YEAR): number {
  const year = track.years.find((y) => y >= chosen) ?? track.years.at(-1)
  if (year === undefined) throw new RangeError(`The ${track.name} track has no years`)
  return year
}

/** Starts a run at `startYear`, through every later year the track has. */
export function createRun(track: Track, startYear: number): Run {
  if (!track.years.includes(startYear)) {
    throw new RangeError(`The ${track.name} track has no ${startYear} shortlist`)
  }
  return {
    track: { slug: track.slug, name: track.name },
    years: track.years.filter((year) => year >= startYear),
    yearIndex: 0,
    step: 'pick',
    keepers: [],
    startedAt: Date.now(),
  }
}

export function currentYear(run: Run): number {
  return run.years[run.yearIndex]!
}

/** The year Undo goes back to, and whether it takes back a pick or a skip. */
export interface UndoableYear {
  year: number
  move: 'pick' | 'skip'
}

/** The year just before this screen, or null on the first year and during a reveal. */
export function undoableYear(run: Run): UndoableYear | null {
  if (run.step === 'kept') return null
  const year = run.step === 'finished' ? currentYear(run) : run.years[run.yearIndex - 1]
  if (year === undefined) return null
  return { year, move: run.keepers.at(-1)?.year === year ? 'pick' : 'skip' }
}

/** Goes back to the year before this screen, without the film kept from it, if any. */
export function undoYear(run: Run): Run {
  const last = undoableYear(run)
  if (!last) return run
  return {
    ...run,
    yearIndex: run.years.indexOf(last.year),
    step: 'pick',
    keepers: last.move === 'pick' ? run.keepers.slice(0, -1) : run.keepers,
  }
}

/** The year after this one, or null on the last year. */
export function followingYear(run: Run): number | null {
  return run.years[run.yearIndex + 1] ?? null
}

/** Records the kept film and moves to its reveal. */
export function keepFilm(run: Run, film: Film): Run {
  if (run.step !== 'pick') return run
  if (film.year !== currentYear(run)) {
    throw new RangeError(`${film.title} isn't from ${currentYear(run)}`)
  }
  return { ...run, step: 'kept', keepers: [...run.keepers, film] }
}

/** Moves on with nothing kept. */
export function skipYear(run: Run): Run {
  return run.step === 'pick' ? advance(run) : run
}

/**
 * Takes the current year out of the run, for a year whose shortlist is gone from
 * the database. It doesn't count as a skip.
 */
export function dropYear(run: Run): Run {
  if (run.step !== 'pick') return run
  const years = run.years.filter((year) => year !== currentYear(run))
  if (run.yearIndex < years.length) return { ...run, years }
  return { ...run, years, yearIndex: Math.max(0, years.length - 1), step: 'finished' }
}

/**
 * What to say about the years passed over just before this one, or null when none
 * were. A track leaves out a year with too few films (see server/seed/rules.ts).
 */
export function leftOutLine(run: Run): string | null {
  const before = run.years[run.yearIndex - 1]
  if (before === undefined) return null
  const [first, last] = [before + 1, currentYear(run) - 1]
  if (first > last) return null
  const films = run.track.slug === ALL_GENRES ? 'films' : `${run.track.name} films`
  if (first === last) return `${first} is left out: too few ${films}.`
  return `${first} ${last - first === 1 ? 'and' : 'to'} ${last} are left out: too few ${films}.`
}

/** Leaves the reveal for the next year. */
export function leaveReveal(run: Run): Run {
  return run.step === 'kept' ? advance(run) : run
}

function advance(run: Run): Run {
  if (followingYear(run) === null) return { ...run, step: 'finished' }
  return { ...run, yearIndex: run.yearIndex + 1, step: 'pick' }
}

/** A new array in random order. `random` is Math.random unless a test passes its own. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j]!, result[i]!]
  }
  return result
}
