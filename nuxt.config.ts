// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  modules: ['@nuxt/eslint'],
  // Design tokens from Figma first, then the global styles built on them.
  // See docs/design-tokens.md.
  css: ['~/assets/css/tokens.css', '~/assets/css/base.css'],
  app: {
    head: {
      // The two Figma text-style fonts, only the weights the styles use.
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: 'anonymous' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@700;800;900&family=Inter:wght@400;500;600&display=swap',
        },
      ],
    },
  },
  runtimeConfig: {
    // Server-only. Set NUXT_DATABASE_URL in .env (see .env.example).
    databaseUrl: '',
  },
})
