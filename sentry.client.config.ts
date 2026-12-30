import * as Sentry from '@sentry/nuxt'
import { cleanReport, collectNothing, isUsed } from './shared/utils/error-report'

// Reports errors in the player's browser. See "Errors and alerts" in README.md.
const { dsn, environment } = useRuntimeConfig().public.sentry

if (dsn) {
  Sentry.init({
    dsn,
    environment,
    dataCollection: collectNothing,
    integrations: (defaults) => defaults.filter(isUsed),
    beforeSend: cleanReport,
  })
}
