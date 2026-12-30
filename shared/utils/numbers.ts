import type { Signal } from './signals.ts'

/** The periods the numbers page offers. `all` has no first day. */
export const PERIODS = [
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: 'all', label: 'All time' },
] as const

export type Period = (typeof PERIODS)[number]['value']

/** What `GET /api/numbers` answers. */
export interface Numbers {
  totals: Record<Signal, number>
  /** The most skipped shortlists, most first. */
  skips: { track: string; year: number; count: number }[]
  /** The first day anything was counted, such as "2026-12-30", or null before that. */
  since: string | null
  /** Whole days since the film data was last fetched from TMDB, or null with no films. */
  filmDataAgeDays: number | null
}

/** Such as "38%", or null when there's nothing to take a share of. */
export function share(part: number, whole: number): string | null {
  return whole === 0 ? null : `${Math.round((part / whole) * 100)}%`
}
