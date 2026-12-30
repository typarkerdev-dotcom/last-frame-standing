import type { Run } from '#shared/utils/run'

/**
 * The run being played, or null before Play. It lives in memory, so a refresh
 * ends it. Saving it in the browser is SCRUM-39.
 */
export const useRun = () => useState<Run | null>('run', () => null)
