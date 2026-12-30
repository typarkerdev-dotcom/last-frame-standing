// Loads the films and shortlists from TMDB into the database: npm run films:load
// See "Load the films" in README.md.
import { appendFileSync } from 'node:fs'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from '../db/schema.ts'
import { yearRange } from '../../shared/utils/years.ts'
import { describeLoad } from './report.ts'
import { rules } from './rules.ts'
import { saveShortlists } from './save.ts'
import { buildShortlists } from './shortlist.ts'
import { createTmdbClient } from './tmdb.ts'

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Set ${name} first. See "Load the films" in README.md.`)
  return value
}

const tmdb = createTmdbClient(requireEnv('TMDB_TOKEN'))
// prepare: false keeps this working through Neon's pooled address too.
const client = postgres(requireEnv('NUXT_DATABASE_URL'), { max: 1, prepare: false })

try {
  // Fail on a bad address now, not after the slow part.
  await client`select 1`

  const genres = await tmdb.listGenres()
  const data = await buildShortlists(tmdb, yearRange(rules.firstYear, rules.lastYear), [
    null,
    ...rules.genreTracks,
  ])
  await saveShortlists(drizzle(client, { schema }), genres, data)

  const report = describeLoad(genres, data)
  console.log(report)
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${report}\n`)
} finally {
  await client.end()
}
