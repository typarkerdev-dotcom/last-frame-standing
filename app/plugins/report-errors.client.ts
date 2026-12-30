/** Long enough for the first films to load before Sentry takes a share of the connection. */
const START_AFTER_MS = 10_000

/**
 * Reports crashes in the player's browser. Sentry itself loads later, or at the first
 * error, so it never holds up the game. See "Errors and alerts" in README.md.
 */
export default defineNuxtPlugin({
  // Before the other plugins, so an error in one of them is heard too.
  enforce: 'pre',
  setup(nuxtApp) {
    const { public: settings } = useRuntimeConfig()
    const { dsn, environment } = settings.sentry
    if (!dsn) return

    let reporter: Promise<typeof import('~/lib/error-reporter')> | undefined
    function start() {
      reporter ??= import('~/lib/error-reporter').then((sentry) => {
        // Sentry has its own listeners for these from here on.
        window.removeEventListener('error', onError)
        window.removeEventListener('unhandledrejection', onRejection)
        sentry.startReporting({
          dsn,
          environment,
          release: settings._sentryRelease as string | undefined,
        })
        return sentry
      })
      // Offline, most likely. The next error tries again.
      reporter.catch(() => (reporter = undefined))
      return reporter
    }
    function report(error: unknown, info?: string) {
      // A 404 the game made on purpose isn't a crash.
      if (isNuxtError(error) && !error.unhandled && (error.statusCode ?? 500) < 500) return
      start().then(
        (sentry) => sentry.report(error, info),
        () => {},
      )
    }
    const onError = (event: ErrorEvent) => report(event.error ?? event.message)
    const onRejection = (event: PromiseRejectionEvent) => report(event.reason)

    window.addEventListener('error', onError)
    window.addEventListener('unhandledrejection', onRejection)
    nuxtApp.hook('app:error', (error) => report(error))
    nuxtApp.hook('vue:error', (error, _instance, info) => report(error, info))
    setTimeout(() => start().catch(() => {}), START_AFTER_MS)
  },
})
