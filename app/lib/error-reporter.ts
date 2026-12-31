import { captureException, init } from '@sentry/nuxt'
import { cleanReport, collectNothing, isUsed } from '#shared/utils/error-report'

// Loaded apart from the game, because Sentry is a third of its size. See
// plugins/report-errors.client.ts.

/** Starts Sentry. From then on it also hears about errors nothing else caught. */
export function startReporting(options: { dsn: string; environment: string; release?: string }) {
  init({
    ...options,
    dataCollection: collectNothing,
    integrations: (defaults) => defaults.filter(isUsed),
    beforeSend: cleanReport,
  })
}

export function report(error: unknown, info?: string) {
  captureException(error, {
    captureContext: { contexts: { nuxt: { info } } },
    mechanism: { handled: false, type: 'auto.function.nuxt.app-error' },
  })
}
