// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  modules: ['@nuxt/eslint'],
  runtimeConfig: {
    // Server-only. Set NUXT_DATABASE_URL in .env (see .env.example).
    databaseUrl: '',
  },
})
