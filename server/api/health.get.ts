import { yearRange } from '#shared/utils/years'

// Sample server route: GET /api/health
// Confirms the API is up. Real game routes come in later backlog items.
export default defineEventHandler(() => {
  const years = yearRange(1970, 1979)
  return {
    status: 'ok',
    app: 'last-frame-standing',
    sampleYears: { first: years[0], last: years.at(-1), count: years.length },
  }
})
