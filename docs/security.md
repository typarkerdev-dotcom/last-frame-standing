# Security

This page covers what could go wrong with the game, how each risk is handled, and a check against [OWASP ASVS 5.0.0](https://github.com/OWASP/ASVS/tree/v5.0.0) Level 1. It ends with what the scans have found so far. Last reviewed on December 30, 2026.

The game is small on purpose: no accounts, no payments, no forms that send text, and no personal data in the database. Most of the risk is in the code it depends on, the keys used to load films, and someone running up the hosting or database usage.

## What needs protecting

| Asset                                 | Why it matters                                                                       |
| ------------------------------------- | ------------------------------------------------------------------------------------ |
| Database connection string            | It can change or delete every film and list.                                         |
| TMDB token                            | Anyone holding it can use up our TMDB access.                                        |
| The site itself                       | A script added to a page would run in players' browsers, under the portfolio's name. |
| Hosting and database usage            | Both are on free plans. A flood of requests could take the game offline.             |
| The film data                         | It's public, and the loader can rebuild it, but wrong data breaks the game.          |
| The run saved in the player's browser | It holds only film picks. It never goes to the server.                               |
| The play counts                       | They're anonymous totals, so a leak harms nobody, but fake ones would mislead us.    |

## Entry points and trust boundaries

```mermaid
flowchart LR
  subgraph player[Player's browser, not trusted]
    page[Game pages]
    saved[(Saved run)]
  end
  subgraph vercel[Vercel]
    edge[CDN]
    nitro[Nitro server: pages and API]
  end
  subgraph actions[GitHub Actions]
    seed[Film loader]
    keys[Repository secrets]
  end
  db[(Neon Postgres)]
  tmdb[TMDB]
  sentry[Sentry]

  page <--> saved
  page -- 1. HTTPS --> edge --> nitro
  page -- 2. posters --> tmdb
  nitro -- 3. SQL over TLS --> db
  keys --> seed
  seed -- 4. film data --> tmdb
  seed -- 5. SQL over TLS --> db
  page -- 6. error reports --> sentry
  nitro -- 6. error reports --> sentry
  seed -- 6. refresh result --> sentry
```

1. **Browser to server.** Anyone can send anything. The server reads the genre track and year in `/api/shortlists/<track>/<year>`, the film id in `/api/films/<id>/credits`, the film ids in `/api/shared-people`, the period in `/api/numbers`, and the body of `POST /api/counts`; `/api/tracks`, `/api/health` and `/api/health/database` take nothing. `POST /api/counts` is the only route that writes, and all it can do is add to the daily play counts.
2. **Browser to TMDB.** Posters come straight from `image.tmdb.org`, so TMDB sees the player's address.
3. **Server to database.** Nitro holds the connection string in a server-only setting.
4. **Loader to TMDB.** The answers are outside data. They are saved to the database and later shown as text.
5. **Loader to database.** Only two workflows write film data to the hosted database, "Load films" and "Delete films", and both run only from `main`.
6. **Error reports to Sentry.** Only what `cleanReport` in `shared/utils/error-report.ts` lets through. Sentry sees a player's address when their browser sends a report, but is set not to store it. Anyone can send made-up reports to the address in the page; at worst that uses up the month's free reports.

## Top threats

| Threat                                                        | How it's handled                                                                                                                                                                                                                                                |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A key leaks through the code, the logs or the browser bundle  | Keys live in Vercel and GitHub settings. gitleaks reads the whole git history on every pull request. A test builds the site with made-up keys and fails if one shows up in the browser's files.                                                                 |
| A package we use has a known hole, or is taken over           | `npm ci` installs only what `package-lock.json` lists. npm audit fails on high and critical advisories, and Dependabot alerts are on. GitHub Actions are pinned to exact commits.                                                                               |
| A film title or other outside text runs as a script (XSS)     | Vue escapes text, and the code scan fails on raw HTML (`v-html`). If something still got in, the Content Security Policy runs only our own files and scripts carrying that response's nonce.                                                                    |
| SQL injection through the track or year                       | Both must match a strict pattern before the database is asked, and Drizzle sends them as parameters.                                                                                                                                                            |
| A flood of requests uses up the free plans                    | Good API answers are cached at the edge for an hour. Each address gets 300 pages and API answers a minute, then a 429. In front of that, a Vercel firewall rule limits the API, and Vercel has its own DDoS protection. See [the limit's limits](#rate-limits). |
| Another site shows the game in a frame to trick clicks        | `frame-ancestors 'none'` and `X-Frame-Options: DENY`.                                                                                                                                                                                                           |
| A pull request from a stranger reads the repository's secrets | GitHub gives pull requests from forks no secrets, and the trial load skips them. The hosted load runs only from `main`.                                                                                                                                         |
| Someone sends made-up play counts                             | Other sites are refused, and skips must name a real shortlist. A script can still pose as a player within the rate limits, so treat a sudden jump with doubt.                                                                                                   |
| Someone edits their saved run                                 | It only changes what they see. The server never reads it.                                                                                                                                                                                                       |

## Rules for input

| Input                         | Accepted                                                                  | Otherwise                                                                              |
| ----------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Track in the API address      | 1 to 50 lowercase letters, digits and hyphens                             | 404, without asking the database                                                       |
| Year in the API address       | Four digits, starting 19 or 20                                            | 404, without asking the database                                                       |
| Film id in the API address    | A whole number of up to 9 digits                                          | 404, without asking the database                                                       |
| Films in `/api/shared-people` | 1 to 100 film ids, separated by commas                                    | 400, without asking the database                                                       |
| Body of `POST /api/counts`    | 1 to 100 known signals; a skip also needs a track and a whole-number year | 400, without asking the database. A skip of a shortlist that doesn't exist is left out |
| Period in `/api/numbers`      | `7`, `30` or `all`                                                        | 400, without asking the database                                                       |
| Saved run in the browser      | JSON saved by a version of the game that this one can read                | Dropped, and the player starts fresh                                                   |

## Security headers

`nuxt.config.ts` sends these with every response. The values are in `server/utils/security-headers.ts`.

- **Strict-Transport-Security:** two years. It leaves out subdomains, since the game shares its address with the portfolio and the rule would cover sites that aren't this one.
- **X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy:** no guessing file types, no framing, no full addresses sent to other sites, and no camera, microphone, location, payment or USB.
- **Content-Security-Policy:** pages get theirs from `server/plugins/page-policy.ts`, with a new nonce each time. Scripts and fonts come only from the site, images also from `image.tmdb.org`, and requests go only to the site and to Sentry. API answers get a policy that allows nothing.

Two exceptions to know about:

- Inline styles are allowed, because Vue's `:style` writes them. Inline scripts aren't.
- On Vercel previews only, the policy also allows Vercel's comment toolbar.

A new outside service won't load until its address is added to `pagePolicy`. The dev server sends no page policy, because hot reload needs scripts it would block, so check such a change with `npm run build` and `npm run preview`.

## Rate limits

`server/middleware/rate-limit.ts` counts requests per address and minute. Playing doesn't come close: one year needs one request, and play counts go out together, at most every 10 seconds or when the player leaves the tab. `NUXT_REQUESTS_PER_MINUTE` changes the limit.

The counts live in the memory of each running copy of the server. When Vercel runs several copies, or starts a fresh one, an address can get more than 300. That slows a single noisy visitor but won't stop a spread-out attack.

A [rate limiting rule in Vercel's firewall](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting) counts in front of the site instead. It allows 100 requests a minute per address to paths starting with `/last-frame-standing/api`, then denies the rest. It's set in the Vercel dashboard, not in this repository, so if the game's path changes, the rule has to change too.

## When a package has a known vulnerability

| Severity         | Fix or replace it within                                                     |
| ---------------- | ---------------------------------------------------------------------------- |
| Critical or high | 7 days. The failing check also holds up every other pull request until then. |
| Moderate         | 90 days if it runs on the live site; otherwise when an update is available.  |
| Low              | With the next routine update.                                                |

These time frames are a proposal, sized for one person's side project.

## ASVS Level 1 check

ASVS 5.0.0 has 70 Level 1 requirements. These are the 25 that apply to the game.

| Requirement    | What it asks                                   | Status                                                                                                              |
| -------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| 1.2.1          | Encode output for where it goes                | ✅ Vue escapes text and attributes                                                                                  |
| 1.2.2          | Build addresses safely                         | ✅ Links are fixed; poster addresses always start with `https://image.tmdb.org`                                     |
| 1.2.3          | Escape data placed in scripts                  | ✅ Nuxt writes page data as escaped JSON                                                                            |
| 1.2.4          | Parameterized queries                          | ✅ Every query goes through Drizzle                                                                                 |
| 1.3.2          | No `eval` or the like                          | ✅ None in our code; the page policy blocks it too                                                                  |
| 2.1.1          | Write down the input rules                     | ✅ [Rules for input](#rules-for-input)                                                                              |
| 2.2.1, 2.2.2   | Check input against them, on the server        | ✅ In each route that takes input, with tests                                                                       |
| 3.2.1          | Browsers can't misread an API answer as a page | ✅ `nosniff`, a JSON content type and the API policy                                                                |
| 3.2.2          | Show text as text                              | ✅ No `v-html`; the code scan fails on it                                                                           |
| 3.4.1          | HSTS for at least a year                       | ✅ Two years                                                                                                        |
| 3.4.2          | Cross-origin access is fixed or checked        | ✅ None on pages or the API. Vercel lets other sites read only our static files, which are public                   |
| 3.5.1, 3.5.2   | Refuse forged cross-site requests              | ✅ `POST /api/counts` refuses requests a browser marks as coming from another site. There are no accounts to misuse |
| 3.5.3          | Changes don't use GET                          | ✅ The only route that changes anything is a POST                                                                   |
| 4.1.1          | Correct content type on every response         | ✅ Set by Nitro, UTF-8 for pages                                                                                    |
| 11.4.1         | Approved hashing and random numbers            | ✅ The nonce comes from Node's `crypto`. The gauntlet's draw is only a game, so it isn't covered                    |
| 12.1.1         | TLS 1.2 or 1.3 only                            | ⬜ Vercel handles it; check it on the live address                                                                  |
| 12.2.1, 12.2.2 | HTTPS everywhere, with a trusted certificate   | ⬜ Vercel handles it; check it on the live address                                                                  |
| 13.4.1         | No `.git` folder on the site                   | ✅ Only the build output is published                                                                               |
| 14.2.1         | Nothing sensitive in addresses                 | ✅ Addresses hold only a track, a year, a period or film ids                                                        |
| 15.1.1         | Time frames for fixing packages                | ⬜ Proposed [above](#when-a-package-has-a-known-vulnerability); needs Tyler's OK                                    |
| 15.2.1         | No package past its time frame                 | ✅ Nothing high or critical is open. The moderate ones are listed [below](#what-the-scans-found)                    |
| 15.3.1         | Return only the fields needed                  | ✅ Each query names its columns                                                                                     |

The other 45 don't apply, because the game has none of what they cover: running system commands (1.2.5), rich text input (1.3.1), XML (1.5.1), a multi-step process on the server (2.3.1), cookies (3.3.1), WebSockets (4.4.1), file uploads or files named by users (chapter 5), passwords and sign-in (chapter 6), sessions (chapter 7), private data or roles (chapter 8), signed tokens (chapter 9), OAuth (chapter 10), encryption of its own (11.3.1, 11.3.2), and signed-in data in the browser (14.3.1). Adding accounts or saved runs on the server would bring many of them back.

### Open items

- Check TLS and the certificate on the live address.
- Agree on the time frames for fixing packages.

## What gets scanned

All of these run on every pull request, on `main` after a merge, and every Monday, except the scan of the live site, which runs only on Mondays and by hand. The [README](../README.md#security-scans) says what to do when one fails.

| Scan                    | What it checks                                                                                       |
| ----------------------- | ---------------------------------------------------------------------------------------------------- |
| npm audit               | Every package, direct or nested, against known vulnerabilities                                       |
| gitleaks                | The code and the whole git history, for keys and passwords                                           |
| Semgrep                 | Our TypeScript, Vue components and workflows, for insecure patterns                                  |
| Tests of the built site | The headers, the rate limit, odd API addresses, and that no server setting is in the browser's files |
| OWASP ZAP               | What the running game sends back, both the built game and the live one                               |

## What the scans found

As of December 30, 2026:

| Date   | Scan      | Found                                                                                                                        | What happened                                                                                                                                                                                           |
| ------ | --------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dec 26 | npm audit | High: `tar` 7, deep inside Nuxt's build tools, could be crashed or stalled by a crafted archive                              | Fixed by moving that one dependency to `tar` 8 ([PR 5](https://github.com/typarkerdev-dotcom/last-frame-standing/pull/5))                                                                               |
| Dec 29 | npm audit | High: `node-forge`, used by Nuxt's dev server, could accept certificates it shouldn't                                        | Fixed by updating to 1.6.0 ([PR 7](https://github.com/typarkerdev-dotcom/last-frame-standing/pull/7))                                                                                                   |
| Dec 30 | gitleaks  | A Figma file key in the design tokens snapshot                                                                               | False alarm: it's part of a file's address, not a password. The field was renamed so the scan doesn't mistake it for a key ([PR 10](https://github.com/typarkerdev-dotcom/last-frame-standing/pull/10)) |
| Dec 30 | Semgrep   | Medium: 11 workflow steps used GitHub Actions by a tag, which its owner could point at different code                        | Fixed by pinning each one to an exact commit ([PR 18](https://github.com/typarkerdev-dotcom/last-frame-standing/pull/18))                                                                               |
| Dec 30 | ZAP       | Medium: other sites may read our scripts, styles, fonts and images (`Access-Control-Allow-Origin: *`), on the live site only | Accepted: Vercel adds it to static files, and they're public. The scan still fails if a page or an API answer gets the header                                                                           |
| Dec 30 | ZAP       | Medium: the page policy allows inline styles                                                                                 | Accepted: Vue's `:style` needs them, see [Security headers](#security-headers). Inline scripts stay blocked                                                                                             |

ZAP found nothing high or low, on the built game or the live one. Semgrep found nothing in the app or server code, and gitleaks finds no leaks in the history on `main`.

**Still open:** npm audit lists 14 entries, 13 moderate and 1 low, that don't fail the check. They trace back to three packages, and none runs on the live site:

- `esbuild` (moderate), an old copy inside `drizzle-kit`, which only makes migrations. The hole is in its dev server, which `drizzle-kit` doesn't start for that.
- `minimatch` (moderate), inside Nuxt's build tools and ESLint. It only sees our own file patterns.
- `tar` (low), on Windows only. [PR 9](https://github.com/typarkerdev-dotcom/last-frame-standing/pull/9) from Dependabot updates it.
