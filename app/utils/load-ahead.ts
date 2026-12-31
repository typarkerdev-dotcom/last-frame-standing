import { CARD_POSTER_SIZES, posterSources } from '#shared/utils/posters'
import type { Shortlist } from '#shared/utils/run'

/** The one shortlist loaded before its screen, and the address it came from. */
let ahead: { url: string; list: Promise<Shortlist> } | undefined

export const shortlistUrl = (track: string, year: number) => `/api/shortlists/${track}/${year}`

/**
 * Loads a year's films and posters while the player is still on the screen before it,
 * so they're there at once. If it fails, the year's own screen loads them as usual.
 */
export async function loadAhead(track: string, year: number) {
  const url = shortlistUrl(track, year)
  if (ahead?.url === url) return
  const list = $fetch<Shortlist>(url, { retry: 0, timeout: LOAD_TIMEOUT_MS })
  ahead = { url, list }
  try {
    const { films } = await list
    // The same sizes as the cards, so the browser picks the same files.
    for (const { posterPath } of films) {
      if (!posterPath) continue
      const { src, srcset } = posterSources(posterPath)
      const poster = new Image()
      poster.fetchPriority = 'low'
      poster.sizes = CARD_POSTER_SIZES
      poster.srcset = srcset
      poster.src = src
    }
  } catch {
    if (ahead?.list === list) ahead = undefined
  }
}

/** Hands over the shortlist if it was loaded ahead, once, so trying again asks the server. */
export function takeAhead(url: string): Promise<Shortlist> | undefined {
  if (ahead?.url !== url) return undefined
  const { list } = ahead
  ahead = undefined
  return list
}
