// Serves the built game for the browser tests, on a throwaway in-memory Postgres
// filled with the films in films.ts. Playwright starts it (playwright.config.ts).
import { spawn } from 'node:child_process'
import { connect, createServer } from 'node:net'
import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import * as schema from '../../server/db/schema.ts'
import { saveShortlists } from '../../server/seed/save.ts'
import { GENRES, seed } from './films.ts'

const APP_PORT = Number(process.env.PORT)
const DB_PORT = APP_PORT + 1
/** As many connections as the app opens (server/utils/db.ts). */
const CONNECTIONS = 5

const first = new PGlite()
const db = drizzle(first, { schema })
await migrate(db, { migrationsFolder: './drizzle' })
await saveShortlists(db, GENRES, seed)

// PGlite is one database session, and queries from two connections can trip over
// each other in it. So each connection gets its own copy.
const free: number[] = []
for (let i = 1; i <= CONNECTIONS; i++) {
  const copy = i === CONNECTIONS ? first : ((await first.clone()) as PGlite)
  const port = DB_PORT + i
  // Room for a new connection while the last one is still closing.
  await new PGLiteSocketServer({ db: copy, port, maxConnections: 2 }).start()
  free.push(port)
}
createServer((client) => {
  const port = free.shift()
  if (port === undefined) return client.destroy()
  const copy = connect(port, '127.0.0.1')
  client.pipe(copy).pipe(client)
  client.on('error', () => copy.destroy())
  copy.on('error', () => client.destroy())
  client.on('close', () => {
    copy.destroy()
    free.push(port)
  })
}).listen(DB_PORT, '127.0.0.1')

const app = spawn(process.execPath, ['.output/server/index.mjs'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    HOST: '127.0.0.1',
    NUXT_DATABASE_URL: `postgres://postgres@127.0.0.1:${DB_PORT}/postgres`,
  },
})
app.on('exit', (code) => process.exit(code ?? 1))
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    app.kill()
    process.exit()
  })
}
