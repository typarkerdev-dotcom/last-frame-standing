// The signals that show whether the game works for players (SCRUM-57). Each is only
// ever a count: nothing here says who played, or ties one count to another.
import { finalsStage } from './finals.ts'
import { followingYear, type Run } from './run.ts'

export const SIGNALS = [
  'run-started',
  'run-finished',
  'year-skipped',
  'decade-finals-finished',
  'gauntlet-started',
  'gauntlet-completed',
  'play-again',
] as const

export type Signal = (typeof SIGNALS)[number]

/** One thing that happened, as the game reports it to `POST /api/counts`. */
export interface PlayCount {
  signal: Signal
  /** Only for `year-skipped`: which shortlist was skipped. */
  track?: string
  year?: number
}

/** The most a browser sends at once. A run has fewer years than this. */
export const MAX_COUNTS = 100

/** How far a run has got, each step only once it's reached. */
function reachedBy(run: Run): Signal[] {
  if (run.step === 'pick') return []
  // The reveal of the last film kept comes after the last choice.
  if (run.step === 'kept') return followingYear(run) === null ? ['run-finished'] : []

  const stage = finalsStage(run).name
  if (stage === 'nothing-kept' || stage === 'decade-final') return ['run-finished']
  const reached: Signal[] = ['run-finished', 'decade-finals-finished']
  if (stage !== 'decade-winners') reached.push('gauntlet-started')
  if (stage === 'champion') reached.push('gauntlet-completed')
  return reached
}

/**
 * What to count now that the run has changed. The run remembers what was counted, so
 * a refresh, or an Undo and the same step again, adds nothing. A run that was never
 * counted as started (from before the game counted) isn't counted as finished either.
 */
export function newlyReached(run: Run): Signal[] {
  const counted = run.counted ?? []
  if (!counted.includes('run-started')) return []
  return reachedBy(run).filter((signal) => !counted.includes(signal))
}

export function markCounted(run: Run, signals: Signal[]): Run {
  return { ...run, counted: [...(run.counted ?? []), ...signals] }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

/** The counts in a request, or null if it isn't one the game would send. */
export function parseCounts(body: unknown): PlayCount[] | null {
  const counts = isRecord(body) ? body.counts : undefined
  if (!Array.isArray(counts) || counts.length === 0 || counts.length > MAX_COUNTS) return null

  const parsed: PlayCount[] = []
  for (const count of counts) {
    const signal = isRecord(count) && SIGNALS.find((s) => s === count.signal)
    if (!signal) return null
    if (signal !== 'year-skipped') {
      parsed.push({ signal })
      continue
    }
    const { track, year } = count
    if (typeof track !== 'string' || typeof year !== 'number' || !Number.isInteger(year))
      return null
    parsed.push({ signal, track, year })
  }
  return parsed
}
