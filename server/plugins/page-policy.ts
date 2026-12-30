import { randomBytes } from 'node:crypto'
import { reportOrigin } from '#shared/utils/error-report'

/** Gives every page a Content Security Policy with a nonce of its own. */
export default defineNitroPlugin((nitro) => {
  // The dev server's hot reload needs scripts this policy would block.
  if (import.meta.dev) return

  nitro.hooks.hook('render:html', (html, { event }) => {
    const nonce = randomBytes(16).toString('base64')
    // Only the parts Nuxt writes. `html.body` holds the drawn page, with text from the
    // database, so a script that got in there must not be given the nonce.
    html.head = html.head.map((part) => addNonce(part, nonce))
    html.bodyAppend = html.bodyAppend.map((part) => addNonce(part, nonce))
    const vercelToolbar = process.env.VERCEL_ENV === 'preview'
    const reportsTo = reportOrigin(useRuntimeConfig(event).public.sentry.dsn)
    setHeader(event, 'content-security-policy', pagePolicy(nonce, { reportsTo, vercelToolbar }))
  })

  nitro.hooks.hook('render:response', (response) => {
    // No need to tell everyone what the site is built with.
    delete response.headers?.['x-powered-by']
  })
})
