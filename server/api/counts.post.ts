import { parseCounts } from '#shared/utils/signals'
import { addPlayCounts } from '../db/play-counts'

// POST /api/counts
// Adds to the daily play counts. It keeps nothing about who sent them.
export default defineEventHandler(async (event) => {
  // Browsers say where a request comes from. Another site has no reason to send one.
  const from = getHeader(event, 'sec-fetch-site')
  if (from && from !== 'same-origin') {
    throw createError({ statusCode: 403, statusMessage: 'Only the game can send counts' })
  }
  const counts = parseCounts(await readBody(event).catch(() => null))
  if (!counts) throw createError({ statusCode: 400, statusMessage: 'Not a list of counts' })

  // Previews share the live database, and trying one out isn't playing.
  const isPreview = process.env.VERCEL_ENV === 'preview'
  if (!isPreview) await addPlayCounts(useDb(), counts)
  setResponseStatus(event, 204)
  return null
})
