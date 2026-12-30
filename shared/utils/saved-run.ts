import { finalsStage, pickInFinals, type Finals } from './finals.ts'
import { leaveReveal, type Film, type Run, type Track } from './run.ts'

/** Raise this when `Run` changes shape, so a run saved by an older version is dropped. */
const VERSION = 2

/**
 * A run holds TMDB's details for each film kept, and TMDB's terms allow keeping
 * those for 6 months. It counts from the start, because playing on doesn't refresh them.
 */
const MAX_AGE_MS = 150 * 24 * 60 * 60 * 1000

export function saveRun(run: Run): string {
  return JSON.stringify({ version: VERSION, run })
}

/** The saved run, or null if there's none, it's too old, or it isn't one the game can play. */
export function loadRun(saved: string | null, now: number = Date.now()): Run | null {
  if (!saved) return null
  try {
    const { version, run } = JSON.parse(saved)
    if (version !== VERSION || !isPlayable(run) || now - run.startedAt > MAX_AGE_MS) return null
    // The reveal grows out of the poster just tapped, which a refresh has lost.
    return leaveReveal(run)
  } catch {
    return null
  }
}

/**
 * Whether to offer `run` to a player who comes back: it's begun and not over. If
 * `tracks` no longer has its track, there are no more films to pick, so it must
 * at least have reached the finals.
 */
export function canContinue(run: Run | null, tracks?: Track[]): run is Run {
  if (!run) return false
  if (run.step === 'finished') return !['champion', 'nothing-kept'].includes(finalsStage(run).name)
  if (tracks && !tracks.some((track) => track.slug === run.track.slug)) return false
  return run.yearIndex > 0 || run.keepers.length > 0
}

/** Checks everything the screens rely on. It may throw instead, on a value of the wrong type. */
function isPlayable(run: Run): boolean {
  const { track, years, yearIndex, step, keepers, startedAt, finals, counted } = run
  const year = years[yearIndex]
  const isText = (value: unknown) => typeof value === 'string'
  const isTextOrNull = (value: unknown) => value === null || isText(value)
  const isFilm = (film: Film) =>
    Number.isInteger(film.id) &&
    isText(film.title) &&
    isTextOrNull(film.director) &&
    isTextOrNull(film.posterPath) &&
    (film.budgetUsd === null || Number.isFinite(film.budgetUsd))

  return (
    Number.isFinite(startedAt) &&
    isText(track.slug) &&
    isText(track.name) &&
    year !== undefined &&
    years.every(Number.isInteger) &&
    isAscending(years) &&
    ['pick', 'kept', 'finished'].includes(step) &&
    (step !== 'finished' || yearIndex === years.length - 1) &&
    keepers.every(isFilm) &&
    isAscending(keepers.map((film) => film.year)) &&
    keepers.every((film) => years.includes(film.year)) &&
    keepers.every((film) => (step === 'pick' ? film.year < year : film.year <= year)) &&
    (step !== 'kept' || keepers.at(-1)?.year === year) &&
    (counted === undefined || (Array.isArray(counted) && counted.every(isText))) &&
    (!finals || areFinalsPlayable(run, finals))
  )
}

const isAscending = (numbers: number[]) => numbers.every((n, i) => i === 0 || n > numbers[i - 1]!)

/** Plays the finals again from the start. `pickInFinals` throws on a pick that wasn't on offer. */
function areFinalsPlayable(run: Run, { decadeWinners, draw, matchWinners }: Finals): boolean {
  if (run.step !== 'finished') return !decadeWinners.length && !draw && !matchWinners.length
  const pick = (from: Run, id: number) =>
    pickInFinals(
      from,
      run.keepers.find((film) => film.id === id)!,
    )

  const decided = decadeWinners.reduce(pick, { ...run, finals: undefined })
  if (!draw) return matchWinners.length === 0
  const drawn = [...draw].sort((a, b) => a - b).join()
  const kept = run.keepers.map((film) => film.id).sort((a, b) => a - b)
  if (finalsStage(decided).name !== 'decade-winners' || drawn !== kept.join()) return false
  matchWinners.reduce(pick, { ...run, finals: { decadeWinners, draw, matchWinners: [] } })
  return true
}
