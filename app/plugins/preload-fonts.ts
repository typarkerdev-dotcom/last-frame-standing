/** Starts the Latin font files early, since every page uses both. */
export default defineNuxtPlugin(() => {
  const fonts = [
    '/fonts/big-shoulders-display/big-shoulders-display-latin.woff2',
    '/fonts/inter/inter-latin.woff2',
  ] as const
  useHead({
    link: fonts.map((font) => ({
      rel: 'preload',
      href: publicFile(font),
      as: 'font',
      type: 'font/woff2',
      crossorigin: 'anonymous',
    })),
  })
})
