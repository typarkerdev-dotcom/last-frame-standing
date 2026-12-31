import { expect, it } from 'vitest'
import { retriedTestsComment } from '../../.github/scripts/comment-retried-tests.ts'

const zoom = '[phone] tutorial.spec.ts › fits a screen zoomed in to 400%'

it('lists every test that needed a retry', () => {
  const comment = retriedTestsComment([`${zoom}\n`, ''], false)
  expect(comment).toContain('**1 browser test passed only after a retry.**')
  expect(comment).toContain(`- \`${zoom}\``)
})

it('stays quiet when nothing was retried', () => {
  expect(retriedTestsComment(['', ''], false)).toBeUndefined()
})

it('corrects an earlier comment once nothing is retried', () => {
  expect(retriedTestsComment(['', ''], true)).toContain('No browser test needed a retry')
})

it("doesn't call a run clean when a screen size has no results", () => {
  expect(retriedTestsComment([''], true)).toBeUndefined()
  expect(retriedTestsComment([`${zoom}\n`], false)).toContain(zoom)
})
