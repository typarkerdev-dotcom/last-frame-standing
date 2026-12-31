import type { NuxtApp } from '#app'
import type { Track } from '#shared/utils/run'

// Kept from one screen to the next, but Try again must really ask again.
const kept = (key: string, nuxtApp: NuxtApp, { cause }: { cause: string }) =>
  cause === 'initial' ? nuxtApp.payload.data[key] : undefined

/**
 * The genre tracks and their years. The title screen gets them early (`ahead`), so the
 * start sheet opens at once.
 */
export const useTracks = ({ ahead = false } = {}) =>
  useFetch<Track[]>('/api/tracks', {
    key: 'tracks',
    timeout: LOAD_TIMEOUT_MS,
    getCachedData: kept,
    server: !ahead,
    lazy: ahead,
  })
