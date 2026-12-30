import { and, desc, eq, gt, max, min, sql, sum } from 'drizzle-orm'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import type { Numbers } from '../../shared/utils/numbers.ts'
import { SIGNALS, type PlayCount, type Signal } from '../../shared/utils/signals.ts'
import { listTracks } from './queries.ts'
import * as schema from './schema.ts'

const { playCounts, shortlists } = schema

type Db<T extends PgQueryResultHKT> = PgDatabase<T, typeof schema>

/** How many skipped shortlists the numbers page lists. */
const MOST_SKIPPED = 10

/** Adds to today's counts. Skips of a shortlist that doesn't exist are left out. */
export async function addPlayCounts<T extends PgQueryResultHKT>(db: Db<T>, counts: PlayCount[]) {
  const tracks = counts.some((count) => count.signal === 'year-skipped') ? await listTracks(db) : []
  const isReal = ({ signal, track, year }: PlayCount) =>
    signal !== 'year-skipped' || tracks.some((t) => t.slug === track && t.years.includes(year!))

  // One row each, because an insert can't add to the same row twice.
  const rows = new Map<string, typeof playCounts.$inferInsert>()
  for (const count of counts.filter(isReal)) {
    const { signal, track = null, year = null } = count
    const key = `${signal} ${track} ${year}`
    rows.set(key, { signal, track, year, count: (rows.get(key)?.count ?? 0) + 1 })
  }
  if (rows.size === 0) return

  // Always in the same order, so two players' inserts can't each wait for the other.
  const sorted = [...rows].sort(([a], [b]) => (a < b ? -1 : 1)).map(([, row]) => row)
  await db
    .insert(playCounts)
    .values(sorted)
    .onConflictDoUpdate({
      target: [playCounts.day, playCounts.signal, playCounts.track, playCounts.year],
      set: { count: sql`${playCounts.count} + excluded.count` },
    })
}

/** The totals for the last `days` days, today included, or for all time. */
export async function readNumbers<T extends PgQueryResultHKT>(
  db: Db<T>,
  days: number | null,
): Promise<Numbers> {
  const inPeriod =
    days === null
      ? undefined
      : gt(playCounts.day, sql`(now() at time zone 'America/Los_Angeles')::date - ${days}::int`)
  const total = sum(playCounts.count).mapWith(Number)

  const bySignal = await db
    .select({ signal: playCounts.signal, total })
    .from(playCounts)
    .where(inPeriod)
    .groupBy(playCounts.signal)
  const skips = await db
    .select({ track: playCounts.track, year: playCounts.year, count: total })
    .from(playCounts)
    .where(and(eq(playCounts.signal, 'year-skipped'), inPeriod))
    .groupBy(playCounts.track, playCounts.year)
    .orderBy(desc(total), playCounts.track, playCounts.year)
    .limit(MOST_SKIPPED)
  const [first] = await db.select({ day: min(playCounts.day) }).from(playCounts)
  const [films] = await db.select({ fetchedAt: max(shortlists.builtAt) }).from(shortlists)

  const totals = Object.fromEntries(SIGNALS.map((signal) => [signal, 0])) as Record<Signal, number>
  for (const row of bySignal) totals[row.signal] = row.total
  return {
    totals,
    skips: skips.map(({ track, year, count }) => ({ track: track!, year: year!, count })),
    since: first?.day ?? null,
    filmDataAgeDays: films?.fetchedAt
      ? Math.floor((Date.now() - films.fetchedAt.getTime()) / 86_400_000)
      : null,
  }
}
