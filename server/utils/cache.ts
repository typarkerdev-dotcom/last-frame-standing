import type { H3Event } from 'h3'

/**
 * Lets the edge answer for an hour, then refresh in the background, so the
 * database is read only when the cache is cold. The films change only when the
 * loader runs. Call it once the answer is in hand, so errors aren't cached.
 */
export function cacheAtEdge(event: H3Event) {
  setHeader(event, 'cache-control', 'public, s-maxage=3600, stale-while-revalidate=86400')
}
