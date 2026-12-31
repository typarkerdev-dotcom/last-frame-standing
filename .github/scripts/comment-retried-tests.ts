// Says on the pull request which browser tests passed only on their second try, because
// the checks are green either way: node comment-retried-tests.ts <folder>
// The folder has a file for each screen size, from test/e2e/retried-tests-reporter.ts.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const MARK = '<!-- retried-tests -->'
const SCREENS = 2

/** The comment to show, or undefined to leave things as they are. */
export function retriedTestsComment(files: string[], hasComment: boolean) {
  const retried = files.flatMap((file) => file.split('\n').filter(Boolean)).sort()
  if (retried.length) {
    const count = retried.length === 1 ? '1 browser test' : `${retried.length} browser tests`
    const list = retried.map((test) => `- \`${test}\``).join('\n')
    return `${MARK}\n**${count} passed only after a retry.** The first try failed, which a green check doesn't show:\n\n${list}\n\nA test on this list in two separate runs gets a ticket labeled \`bug\`.`
  }
  // A size with no file didn't finish, so nobody knows whether it was clean.
  if (hasComment && files.length === SCREENS) {
    return `${MARK}\nNo browser test needed a retry in the latest run.`
  }
}

async function github(path: string, method = 'GET', body?: object) {
  const response = await fetch(`${process.env.GITHUB_API_URL}${path}`, {
    method,
    headers: {
      accept: 'application/vnd.github+json',
      authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`)
  return response.json()
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const folder = process.argv[2]!
  const files = readdirSync(folder).map((name) => readFileSync(join(folder, name), 'utf8'))
  const repository = `/repos/${process.env.GITHUB_REPOSITORY}`
  const comments: { id: number; body: string; user: { login: string } }[] = await github(
    `${repository}/issues/${process.env.PULL_REQUEST}/comments?per_page=100`,
  )
  const earlier = comments.find(
    ({ body, user }) => user.login === 'github-actions[bot]' && body.startsWith(MARK),
  )
  const body = retriedTestsComment(files, Boolean(earlier))
  if (!body) console.log('Nothing to say.')
  else if (earlier) await github(`${repository}/issues/comments/${earlier.id}`, 'PATCH', { body })
  else await github(`${repository}/issues/${process.env.PULL_REQUEST}/comments`, 'POST', { body })
}
