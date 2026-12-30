import * as Sentry from '@sentry/nuxt'
import { cleanReport, collectNothing, isUsed } from './shared/utils/error-report'

// Reports errors on the server. See "Errors and alerts" in README.md.
// It loads before Nuxt's own settings do, so it reads the environment itself.
const dsn = process.env.NUXT_PUBLIC_SENTRY_DSN

if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.VERCEL_ENV || 'local',
    dataCollection: collectNothing,
    integrations: (defaults) => defaults.filter(isUsed),
    beforeSend: cleanReport,
  })
}
