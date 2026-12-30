// Loads the films and shortlists from TMDB into the database: npm run films:load
// See "Load the films" in README.md.
import { yearRange } from '../../shared/utils/years.ts'
import { publish, requireEnv, withDatabase } from './cli.ts'
import { describeLoad } from './report.ts'
import { checkNotShrunk } from './retention.ts'
import { rules } from './rules.ts'
import { saveShortlists } from './save.ts'
import { buildShortlists } from './shortlist.ts'
import { createTmdbClient } from './tmdb.ts'

const tmdb = createTmdbClient(requireEnv('TMDB_TOKEN'))

await withDatabase(async (db) => {
  const genres = await tmdb.listGenres()
  const data = await buildShortlists(tmdb, yearRange(rules.firstYear, rules.lastYear), [
    null,
    ...rules.genreTracks,
  ])
  await checkNotShrunk(db, data)
  await saveShortlists(db, genres, data)
  publish(describeLoad(genres, data))
})
