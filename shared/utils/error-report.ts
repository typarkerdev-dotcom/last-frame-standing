import type { ErrorEvent } from '@sentry/nuxt'

/** Nothing Sentry could collect about a player, or about the server's settings. */
export const collectNothing = {
  userInfo: false,
  cookies: false,
  httpHeaders: false,
  httpBodies: [],
  urlQueryParams: false,
  databaseQueryData: false,
  hostName: false,
  stackFrameVariables: false,
}

/** Default Sentry features the game doesn't use: visit counts, and clicks and requests before an error. */
export const unusedFeatures = ['BrowserSession', 'ProcessSession', 'Breadcrumbs', 'Console']

/** Whether to run one of Sentry's default features. */
export const isUsed = ({ name }: { name: string }) => !unusedFeatures.includes(name)

/** Contexts that describe the software, not the person using it. */
const SAFE_CONTEXTS = ['browser', 'os', 'runtime', 'nuxt', 'trace']

const SECRETS: [RegExp, string][] = [
  // Connection strings, whatever the scheme, with or without a password.
  [/\b(postgres(?:ql)?):\/\/[^\s"'`]+/gi, '$1://[hidden]'],
  [/\b[\w.-]+\.neon\.(?:tech|build)\b/gi, '[database]'],
  [/\bBearer\s+[\w.~+/=-]+/gi, 'Bearer [hidden]'],
  // Neon's passwords, and JSON web tokens such as TMDB's.
  [/\bnpg_\w+/g, '[hidden]'],
  [/\beyJ[\w-]+\.[\w-]+\.[\w-]+/g, '[hidden]'],
  [/\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[email]'],
  [/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, '[address]'],
  // IPv6: at least four groups, so times such as 12:30:45 are left alone.
  [/(?<![\w:])(?:[\da-f]{0,4}:){3,7}[\da-f]{0,4}(?![\w:])/gi, '[address]'],
]

/** Takes keys, database addresses, emails and IP addresses out of a piece of text. */
export function hideSecrets(text: string): string {
  return SECRETS.reduce((result, [pattern, name]) => result.replace(pattern, name), text)
}

/** An address without what comes after `?` or `#`. */
const pageOnly = (url: string) => url.replace(/[?#].*$/, '')

/**
 * What's sent to Sentry: the error, the page, the time and the version. Everything else
 * is left out here too, so a new Sentry version can't start sending more unnoticed.
 */
export function cleanReport(event: ErrorEvent): ErrorEvent {
  const { exception, contexts, request } = event
  return {
    type: event.type,
    event_id: event.event_id,
    timestamp: event.timestamp,
    platform: event.platform,
    level: event.level,
    environment: event.environment,
    release: event.release,
    transaction: event.transaction && pageOnly(event.transaction),
    message: event.message && hideSecrets(event.message),
    fingerprint: event.fingerprint,
    tags: event.tags,
    // Matches the error to its source maps.
    debug_meta: event.debug_meta,
    sdk: event.sdk,
    sdkProcessingMetadata: event.sdkProcessingMetadata,
    request: request?.url
      ? { url: hideSecrets(pageOnly(request.url)), method: request.method }
      : undefined,
    contexts:
      contexts &&
      Object.fromEntries(Object.entries(contexts).filter(([name]) => SAFE_CONTEXTS.includes(name))),
    exception: exception && {
      values: exception.values?.map((one) => ({
        ...one,
        value: one.value && hideSecrets(one.value),
        stacktrace: one.stacktrace && {
          ...one.stacktrace,
          frames: one.stacktrace.frames?.map(({ vars: _, ...frame }) => frame),
        },
      })),
    },
  }
}

/** The address the browser sends reports to, or undefined when reporting is off. */
export function reportOrigin(dsn: string | undefined): string | undefined {
  return dsn && URL.canParse(dsn) ? new URL(dsn).origin : undefined
}
