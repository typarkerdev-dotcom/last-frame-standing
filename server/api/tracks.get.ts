import { listTracks } from '../db/queries'

// GET /api/tracks
// The genre tracks and years a run can start from, for the start sheet.
export default defineEventHandler(async (event) => {
  const tracks = await listTracks(useDb())
  if (tracks.length > 0) cacheAtEdge(event)
  return tracks
})
