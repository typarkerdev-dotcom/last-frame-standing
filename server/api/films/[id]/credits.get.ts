import { findCredits } from '../../../db/queries'

// GET /api/films/12/credits
// Who made one film, for the card on the end-of-run screen.
export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')!
  // Anything else can't be a real film, so don't ask the database.
  const credits = /^[1-9]\d{0,8}$/.test(id) ? await findCredits(useDb(), Number(id)) : null
  if (!credits) throw createError({ statusCode: 404, statusMessage: 'No film with that id' })
  cacheAtEdge(event)
  return credits
})
