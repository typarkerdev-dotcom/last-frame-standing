import { findShortlist } from '../../../db/queries'

// GET /api/shortlists/horror/1994
// The films for one year on one track, for the pick screen.
export default defineEventHandler(async (event) => {
  const track = getRouterParam(event, 'track')!
  const year = getRouterParam(event, 'year')!
  // Anything else can't be a real track or year, so don't ask the database.
  const valid = /^[a-z0-9-]{1,50}$/.test(track) && /^(19|20)\d{2}$/.test(year)
  const shortlist = valid ? await findShortlist(useDb(), track, Number(year)) : null
  if (!shortlist) {
    throw createError({ statusCode: 404, statusMessage: 'No shortlist for that track and year' })
  }
  cacheAtEdge(event)
  return shortlist
})
