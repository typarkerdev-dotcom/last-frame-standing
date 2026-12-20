import { defineConfig } from 'drizzle-kit'

// Schema changes are generated into ./drizzle and kept in the repo.
// Needs NUXT_DATABASE_URL only when running migrations against a real database.
export default defineConfig({
  dialect: 'postgresql',
  schema: './server/db/schema.ts',
  out: './drizzle',
  dbCredentials: {
    url: process.env.NUXT_DATABASE_URL ?? '',
  },
})
