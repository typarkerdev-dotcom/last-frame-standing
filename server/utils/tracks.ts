import type { H3Event } from 'h3'
import type { Track } from '#shared/utils/run'
import { listTracks } from '../db/queries'

const KEY = 'tracks'
/** The same limits as `cacheAtEdge`: an hour, then a day of answering with the old list while a new one loads. */
const FRESH_MS = 60 * 60 * 1000
const KEEP_MS = 25 * FRESH_MS

interface Saved {
  tracks: Track[]
  at: number
}

/**
 * The tracks for the start page, from the cache when it has them. The page has a nonce of
 * its own, so the CDN can't keep it, and without this every visit would wait for the
 * database, which sleeps when nobody plays. On Vercel all copies of the server share this
 * cache (`nitro.storage` in nuxt.config.ts).
 */
export async function savedTracks(event: H3Event): Promise<Track[]> {
  const cache = useStorage('cache')
  // The cache is only a shortcut, so the game carries on without it.
  const saved = await cache.getItem<Saved>(KEY).catch(() => null)
  const age = saved ? Date.now() - saved.at : Infinity

  async function refresh() {
    const tracks = await listTracks(useDb())
    const saving =
      tracks.length > 0
        ? cache.setItem(KEY, { tracks, at: Date.now() }, { ttl: KEEP_MS / 1000 })
        : cache.removeItem(KEY)
    event.waitUntil(saving.catch(() => {}))
    return tracks
  }
  if (!saved || age > KEEP_MS) return refresh()
  // An old list still beats no list, if the database can't be reached.
  if (age > FRESH_MS) event.waitUntil(refresh().catch(() => {}))
  return saved.tracks
}
