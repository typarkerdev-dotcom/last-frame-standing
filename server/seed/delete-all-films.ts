// Deletes everything that came from TMDB: npm run films:delete-all -- "delete all films"
// See "Delete all TMDB data" in README.md.
import { publish, withDatabase } from './cli.ts'
import { deleteAllFilms } from './retention.ts'

const CONFIRMATION = 'delete all films'

if (process.argv[2] !== CONFIRMATION) {
  console.error(`Nothing was deleted. To go ahead, pass exactly: "${CONFIRMATION}"`)
  process.exit(1)
}

await withDatabase(async (db) => {
  await deleteAllFilms(db)
  publish('## Delete all films\n\nAll TMDB data is deleted from the database.')
})
