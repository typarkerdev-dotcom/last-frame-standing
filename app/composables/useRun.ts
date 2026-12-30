import type { Run } from '#shared/utils/run'

/**
 * The run being played, or null before Play. plugins/keep-run.client.ts saves it,
 * so it outlasts a refresh or a closed tab.
 */
export const useRun = () => useState<Run | null>('run', () => null)

/** Whether there was a saved run that couldn't be brought back. */
export const useRunLost = () => useState('run-lost', () => false)
