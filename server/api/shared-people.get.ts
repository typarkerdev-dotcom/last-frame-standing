import { strongestShared } from '#shared/utils/shared-people'
import { findSharedCredits } from '../db/queries'

// GET /api/shared-people?films=12,48,103
// The people two or more of these films share, for the end-of-run screen.
export default defineEventHandler(async (event) => {
  const { films } = getQuery(event)
  // Up to 100 ids, more than twice the years a run can have. Don't ask the database about anything else.
  if (typeof films !== 'string' || !/^[1-9]\d{0,8}(,[1-9]\d{0,8}){0,99}$/.test(films)) {
    throw createError({ statusCode: 400, statusMessage: 'Films must be a list of ids' })
  }
  const people = strongestShared(await findSharedCredits(useDb(), films.split(',').map(Number)))
  cacheAtEdge(event)
  return people
})
