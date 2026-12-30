import { leaveReveal, type Run } from './run.ts'

/** Raise this when `Run` changes shape, so a run saved by an older version is dropped. */
const VERSION = 1

export function saveRun(run: Run): string {
  return JSON.stringify({ version: VERSION, run })
}

/** The saved run, or null if there's none that this version can read. */
export function loadRun(saved: string | null): Run | null {
  if (!saved) return null
  try {
    const { version, run } = JSON.parse(saved)
    // The reveal grows out of the poster just tapped, which a refresh has lost.
    return version === VERSION ? leaveReveal(run) : null
  } catch {
    return null
  }
}
