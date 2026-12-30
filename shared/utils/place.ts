import { finalsStage } from './finals.ts'
import type { Run } from './run.ts'

/** What the bar says about how far along a run is, and how full its strip is, from 0 to 1. */
export function placeOf(run: Run): { status: string; progress: number } {
  if (run.step !== 'finished') {
    const { yearIndex, years } = run
    const progress = (yearIndex + 1) / years.length
    return { status: `Year ${yearIndex + 1} of ${years.length}`, progress }
  }
  const stage = finalsStage(run)
  switch (stage.name) {
    case 'decade-final': {
      const { number, count } = stage
      return { status: `Decade final ${number} of ${count}`, progress: number / count }
    }
    case 'decade-winners':
      return { status: 'Decade winners', progress: 1 }
    case 'match': {
      const { round, roundCount, played, total } = stage
      const at = round === roundCount ? 'The final' : `Round ${round} of ${roundCount}`
      return { status: `Gauntlet · ${at}`, progress: (played + 1) / total }
    }
    case 'champion':
      return { status: 'Gauntlet complete', progress: 1 }
    default:
      return { status: 'Run finished', progress: 1 }
  }
}
