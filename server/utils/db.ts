import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from '../db/schema'

let db: ReturnType<typeof connect> | undefined

function connect(url: string) {
  // The hosted database goes through a connection pooler, which doesn't keep prepared statements.
  return drizzle(postgres(url, { max: 5, idle_timeout: 20, prepare: false }), { schema })
}

/** The app's database, connected on first use. */
export function useDb() {
  if (!db) {
    const { databaseUrl } = useRuntimeConfig()
    if (!databaseUrl) throw new Error('NUXT_DATABASE_URL is not set. See README.md.')
    db = connect(databaseUrl)
  }
  return db
}
