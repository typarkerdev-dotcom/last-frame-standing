import { PGlite } from '@electric-sql/pglite'
import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import * as schema from '../../server/db/schema'

/** A real Postgres, in memory, built by the project's own migrations. */
export async function createDb() {
  const db = drizzle(new PGlite(), { schema })
  await migrate(db, { migrationsFolder: './drizzle' })
  return db
}

export type Db = Awaited<ReturnType<typeof createDb>>

/**
 * Empties every table and starts the ids over, as in a new database. Starting
 * Postgres takes seconds and this takes milliseconds, so a file's tests share one.
 */
export async function emptyDb(db: Db) {
  const { rows } = await db.execute<{ name: string }>(
    sql`select quote_ident(tablename) as name from pg_tables where schemaname = 'public'`,
  )
  const names = rows.map((row) => row.name).join(', ')
  await db.execute(sql.raw(`truncate ${names} restart identity cascade`))
}
