import { apiPolicy, securityHeaders } from './server/utils/security-headers'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  modules: ['@nuxt/eslint', '@sentry/nuxt/module'],
  // Self-hosted fonts, then the design tokens from Figma, then the global
  // styles built on them. See docs/design-tokens.md.
  css: ['~/assets/css/fonts.css', '~/assets/css/tokens.css', '~/assets/css/base.css'],
  app: {
    head: { htmlAttrs: { lang: 'en' } },
    // The game lives at tylerparkerdev.com/last-frame-standing, so on Vercel every
    // address starts with that. Elsewhere it stays at `/`. See README.md.
    baseURL: process.env.VERCEL ? '/last-frame-standing/' : '/',
  },
  routeRules: {
    // Pages get their Content Security Policy in server/plugins/page-policy.ts.
    '/**': { headers: securityHeaders },
    '/api/**': { headers: { 'content-security-policy': apiPolicy } },
    // The run is saved in the browser, so the server can't draw these pages.
    '/play': { ssr: false },
    '/your-run': { ssr: false },
    // Not linked from the game, and not for search engines.
    '/numbers': { ssr: false, headers: { 'x-robots-tag': 'noindex' } },
  },
  // Shared by every copy of the server on Vercel. Elsewhere it's this server's memory.
  // See server/utils/tracks.ts.
  nitro: process.env.VERCEL ? { storage: { cache: { driver: 'vercel-runtime-cache' } } } : {},
  runtimeConfig: {
    // Server-only. Set NUXT_DATABASE_URL in .env (see .env.example).
    databaseUrl: '',
    // How many pages and API answers one address can ask for. NUXT_REQUESTS_PER_MINUTE changes it.
    requestsPerMinute: 300,
    public: {
      sentry: {
        // Where error reports go. NUXT_PUBLIC_SENTRY_DSN sets it; empty turns reporting off.
        dsn: '',
        environment: process.env.VERCEL_ENV || 'local',
      },
    },
  },
  // Uploads source maps, so errors point at our code and not the minified files. Only
  // builds on Vercel have the token. See "Errors and alerts" in README.md.
  sentry: {
    org: 'typarkerdev',
    project: 'last-frame-standing',
    authToken: process.env.SENTRY_AUTH_TOKEN,
    telemetry: false,
    bundleSizeOptimizations: { excludeTracing: true },
  },
  hooks: {
    // Every page would otherwise ask the browser to fetch Sentry early. It loads later, by
    // itself (app/plugins/report-errors.client.ts).
    'build:manifest': (manifest) => {
      for (const file of Object.values(manifest)) {
        if (file.src?.endsWith('lib/error-reporter.ts')) file.prefetch = false
      }
    },
  },
  sourcemap: { client: process.env.SENTRY_AUTH_TOKEN ? 'hidden' : false },
})
