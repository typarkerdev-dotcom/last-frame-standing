import { apiPolicy, securityHeaders } from './server/utils/security-headers'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  modules: ['@nuxt/eslint'],
  // Self-hosted fonts, then the design tokens from Figma, then the global
  // styles built on them. See docs/design-tokens.md.
  css: ['~/assets/css/fonts.css', '~/assets/css/tokens.css', '~/assets/css/base.css'],
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      // Start the Latin font files early, since every page uses both.
      link: [
        {
          rel: 'preload',
          href: '/fonts/big-shoulders-display/big-shoulders-display-latin.woff2',
          as: 'font',
          type: 'font/woff2',
          crossorigin: 'anonymous',
        },
        {
          rel: 'preload',
          href: '/fonts/inter/inter-latin.woff2',
          as: 'font',
          type: 'font/woff2',
          crossorigin: 'anonymous',
        },
      ],
    },
  },
  routeRules: {
    // Pages get their Content Security Policy in server/plugins/page-policy.ts.
    '/**': { headers: securityHeaders },
    '/api/**': { headers: { 'content-security-policy': apiPolicy } },
    // The run is saved in the browser, so the server can't draw these pages.
    '/play': { ssr: false },
    '/your-run': { ssr: false },
  },
  runtimeConfig: {
    // Server-only. Set NUXT_DATABASE_URL in .env (see .env.example).
    databaseUrl: '',
    // How many pages and API answers one address can ask for. NUXT_REQUESTS_PER_MINUTE changes it.
    requestsPerMinute: 300,
  },
})
