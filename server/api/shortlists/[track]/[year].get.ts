import { findShortlist } from '../../../db/queries'

// GET /api/shortlists/horror/1994
// The films for one year on one track, for the pick screen.
export default defineEventHandler(async (event) => {
  const track = getRouterParam(event, 'track')!
  const year = getRouterParam(event, 'year')!
  const shortlist = /^\d{4}$/.test(year) ? await findShortlist(useDb(), track, Number(year)) : null
  if (!shortlist) {
    throw createError({ statusCode: 404, statusMessage: 'No shortlist for that track and year' })
  }
  cacheAtEdge(event)
  return shortlist
})
