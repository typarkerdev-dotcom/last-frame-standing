// What the film commands share: settings, a database connection and the report.
import { appendFileSync } from 'node:fs'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from '../db/schema.ts'

export function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Set ${name} first. See "Load the films" in README.md.`)
  return value
}

/** Runs `work` with the database at NUXT_DATABASE_URL, then disconnects. */
export async function withDatabase(
  work: (db: ReturnType<typeof drizzle<typeof schema>>) => Promise<void>,
): Promise<void> {
  // prepare: false keeps this working through Neon's pooled address too.
  const client = postgres(requireEnv('NUXT_DATABASE_URL'), { max: 1, prepare: false })
  try {
    // Fail on a bad address now, not after the slow part.
    await client`select 1`
    await work(drizzle(client, { schema }))
  } finally {
    await client.end()
  }
}

/** Prints a report, and puts it on the GitHub Actions run page. */
export function publish(report: string): void {
  console.log(report)
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${report}\n\n`)
}
