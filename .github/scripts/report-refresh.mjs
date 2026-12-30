// Tells Sentry how the monthly film refresh is going, so it can email when one fails or
// never starts: node report-refresh.mjs in_progress|ok|error
// See "Errors and alerts" in README.md. It needs no packages, so it still works when
// installing them is what failed.

const SCHEDULE = {
  // The same as in load-films.yml.
  schedule: { type: 'crontab', value: '23 14 1 * *' },
  timezone: 'UTC',
  // Minutes. GitHub can start a scheduled run late, and the job stops itself after 30.
  checkin_margin: 180,
  max_runtime: 45,
  failure_issue_threshold: 1,
  recovery_threshold: 1,
}

const status = process.argv[2]
if (!['in_progress', 'ok', 'error'].includes(status)) {
  throw new Error('Say how the refresh went: in_progress, ok or error.')
}

// Whatever goes wrong here must not stop the films from loading. If Sentry hears nothing,
// it emails about a missed refresh.
try {
  const dsn = new URL(process.env.SENTRY_DSN)
  const address = `${dsn.origin}/api${dsn.pathname}/cron/film-refresh/${dsn.username}/`
  const response = await fetch(address, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ status, environment: 'production', monitor_config: SCHEDULE }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) throw new Error(`Sentry answered ${response.status}`)
  console.log(`Told Sentry: ${status}`)
} catch (error) {
  // Only the message: the error can hold the address.
  console.log(`::warning::Sentry wasn't told about this refresh: ${error.message}`)
}
