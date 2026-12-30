/** Sent with every response: pages, API answers and static files (see `routeRules`). */
export const securityHeaders = {
  // Two years. Browsers then refuse plain HTTP for this address.
  'strict-transport-security': 'max-age=63072000',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), geolocation=(), microphone=(), payment=(), usb=()',
}

/** For API answers, which are data and should never load or run anything. */
export const apiPolicy = "default-src 'none'; frame-ancestors 'none'"

/**
 * The Content Security Policy for a page. Scripts run only from our own files or with
 * this response's nonce. Styles allow inline ones, because Vue's `:style` needs them.
 *
 * `reportsTo` is where the browser sends error reports (Sentry).
 * `vercelToolbar` adds what Vercel's comment toolbar loads; it's for previews only.
 * https://vercel.com/docs/vercel-toolbar/managing-toolbar#using-a-content-security-policy
 */
export function pagePolicy(
  nonce: string,
  { reportsTo, vercelToolbar = false }: { reportsTo?: string; vercelToolbar?: boolean } = {},
): string {
  const policy: Record<string, string[]> = {
    'default-src': ["'none'"],
    'script-src': ["'self'", `'nonce-${nonce}'`],
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'https://image.tmdb.org'],
    'font-src': ["'self'"],
    'connect-src': ["'self'"],
    'base-uri': ["'none'"],
    'form-action': ["'self'"],
    'frame-ancestors': ["'none'"],
  }
  if (reportsTo) policy['connect-src']!.push(reportsTo)
  if (vercelToolbar) {
    const live = 'https://vercel.live'
    policy['script-src']!.push(live)
    policy['style-src']!.push(live)
    policy['img-src']!.push(live, 'https://vercel.com', 'data:', 'blob:')
    policy['font-src']!.push(live, 'https://assets.vercel.com')
    policy['connect-src']!.push(live, 'wss://ws-us3.pusher.com')
    policy['frame-src'] = [live]
  }
  return Object.entries(policy)
    .map(([directive, sources]) => `${directive} ${sources.join(' ')}`)
    .join('; ')
}

/** Marks the script tags in a piece of HTML as ours. */
export function addNonce(html: string, nonce: string): string {
  return html.replace(/<script(?=[\s>])/g, `<script nonce="${nonce}"`)
}
