import { mkdirSync, writeFileSync } from 'node:fs'
import { basename } from 'node:path'
import type { FullConfig, Reporter, Suite } from '@playwright/test/reporter'

/**
 * Lists the tests that failed, then passed on a retry, in retried-tests/<screen>.txt.
 * CI puts them on the pull request (.github/scripts/comment-retried-tests.ts).
 */
export default class RetriedTestsReporter implements Reporter {
  private suite?: Suite

  onBegin(_config: FullConfig, suite: Suite) {
    this.suite = suite
  }

  onEnd() {
    mkdirSync('retried-tests', { recursive: true })
    for (const project of this.suite?.suites ?? []) {
      const retried = project
        .allTests()
        .filter((test) => test.outcome() === 'flaky')
        .map((test) => `[${project.title}] ${basename(test.location.file)} › ${test.title}\n`)
      writeFileSync(`retried-tests/${project.title}.txt`, retried.join(''))
    }
  }
}
