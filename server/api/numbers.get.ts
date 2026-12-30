import { PERIODS } from '#shared/utils/numbers'
import { readNumbers } from '../db/play-counts'

// GET /api/numbers?period=30
// The play counts for the numbers page.
export default defineEventHandler(async (event) => {
  const asked = getQuery(event).period ?? 'all'
  const period = PERIODS.find(({ value }) => value === asked)?.value
  if (!period) throw createError({ statusCode: 400, statusMessage: 'No such period' })
  setHeader(event, 'cache-control', 'no-store')
  return readNumbers(useDb(), period === 'all' ? null : Number(period))
})
