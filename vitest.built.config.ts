import { defineConfig } from 'vitest/config'

// Tests of the production build. Run `npm run build` first.
export default defineConfig({
  test: {
    include: ['test/built/**/*.test.ts'],
    environment: 'node',
  },
})
