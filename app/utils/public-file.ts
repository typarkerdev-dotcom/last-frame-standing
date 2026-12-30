/**
 * The address of a file in `public/`, for places Nuxt doesn't add the game's base path
 * itself: a bound `:src`, or `useHead`. See "Where it's hosted" in README.md.
 */
export function publicFile(path: `/${string}`): string {
  return useRuntimeConfig().app.baseURL.replace(/\/$/, '') + path
}
