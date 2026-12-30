// Deletes film data that's too old to keep: npm run films:delete-old
// See "Keep the films fresh" in README.md.
import { publish, withDatabase } from './cli.ts'
import { deleteOldFilms, describeCleanup } from './retention.ts'

await withDatabase(async (db) => publish(describeCleanup(await deleteOldFilms(db))))
