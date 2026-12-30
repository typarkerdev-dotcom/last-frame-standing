import { listTracks } from '../../db/queries'

// GET /api/health/database
// Fails when the game can't be played: no database, or no films in it. Sentry asks every
// 30 minutes. More often would keep the database awake and use up Neon's free hours.
export default defineEventHandler(async (event) => {
  setHeader(event, 'cache-control', 'no-store')
  const tracks = await listTracks(useDb())
  if (tracks.length === 0) throw createError({ statusCode: 503, statusMessage: 'No films loaded' })
  return { status: 'ok' }
})
