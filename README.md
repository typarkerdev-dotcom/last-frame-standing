# Last Frame Standing

An original movie game: walk through the years one at a time, keep one film per year, and see what your picks say about your taste. It is built and documented end to end (Discovery, Design, Build, Deploy) as a case study for Tyler Parker's portfolio.

The backlog, roadmap and tech stack live on the [Last Frame Standing Notion board](https://app.notion.com/p/43a8ba1eee8b81148816d581fe5bda3e). Each build item there lands as one small pull request.

## Status

You can start a run and play it through: the start sheet picks a genre track and a start year, and the pick screen keeps one film a year or skips it. Then each decade gets a winner, and the gauntlet, a random head-to-head bracket of every film kept, crowns one. The end-of-run screen lists every year and what you kept.

The database holds the All Genres and Horror shortlists. The first migration is in `drizzle/`. It has been applied to the hosted database (Neon Postgres, through Vercel), and [the film loader](#load-the-films) fills it. The tables are described in [docs/data-model.md](docs/data-model.md).

## Tech stack

| Part          | Choice                                                                |
| ------------- | --------------------------------------------------------------------- |
| App           | [Nuxt](https://nuxt.com) (Vue) with TypeScript                        |
| API           | Nuxt server routes (Nitro), in `server/api`                           |
| UI parts      | [Ark UI](https://ark-ui.com) (headless components for Vue)            |
| Database code | [Drizzle ORM](https://orm.drizzle.team) for Postgres                  |
| Tests         | [Vitest](https://vitest.dev) and [Playwright](https://playwright.dev) |
| Lint / format | ESLint (`@nuxt/eslint`) and Prettier                                  |
| Hosting       | Vercel                                                                |

## Run it locally

You need Node 22 (see `.nvmrc`) and npm.

```bash
npm install
cp .env.example .env   # then set up a local database, below
npm run dev
```

Then open http://localhost:3000. The start sheet needs a database with films in it; without one it says the film list didn't load.

### Set up a local database

You need Postgres 15 or later. With [Docker](https://www.docker.com) installed, this starts one that keeps its data between restarts:

```bash
docker run -d --name lfs-postgres -p 5432:5432 -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=last_frame_standing -v lfs-postgres:/var/lib/postgresql/data postgres:17
```

Put its address in `.env`:

```text
NUXT_DATABASE_URL=postgres://postgres:postgres@localhost:5432/last_frame_standing
```

Then create the tables:

```bash
npm run db:migrate
```

The tables start empty; [Load the films](#load-the-films) fills them. It's safe to run again, since it only applies migrations the database doesn't have yet. After changing `server/db/schema.ts`, run `npm run db:generate` and commit the new files in `drizzle/`.

## The game screens

| Path        | Screen                                                                                                                                                                                                                                                                           |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`         | Start sheet: genre track, start year, Play. It offers only the tracks and years in the database. With an unfinished run saved, it first offers Continue or Start over.                                                                                                           |
| `/play`     | The run: pick screen, a short reveal of the film just kept, then the decade finals, the gauntlet and its bracket. Without a run, it goes back to the start.                                                                                                                      |
| `/your-run` | The end of a run: the film that won, up to three people your films share, then every year by decade with the film kept or "Skipped". Each film opens a card with its cast, crew and budget. Play again goes to the start sheet. Before the run is over, it goes back to `/play`. |
| `/numbers`  | Play numbers, for Tyler: totals only. Nothing links to it, and search engines are told to skip it, but anyone with the address can open it.                                                                                                                                      |

The first time a player presses Play, a three-step animated tutorial (`app/components/game/Tutorial.vue`) comes before the run: keep one film a year, pick each decade's winner, crown one winner. "Skip tutorial" goes straight to the run. Finished or skipped, it doesn't come back in that browser, but "How to play" in the top bar shows it on any screen, over the game (`HowToPlay.vue`), and closing it leaves the run as it was. Each step's animation ends within 5 seconds and then waits for the player, and its posters are drawn in code, so it favors no real film.

The rules of a run (which years, what picking, Skip and Undo do) are plain functions in `shared/utils/run.ts`. The screens read `GET /api/tracks` and `GET /api/shortlists/<track>/<year>`, one year at a time, and load each year while the player is still on the one before it (`app/utils/load-ahead.ts`). [docs/performance.md](docs/performance.md) has the speed measurements. Picking a poster keeps that film at once: its poster grows from the pick screen to fill the view, with its director and budget, while the next year waits behind it (a click moves on early), and Undo goes back a year, whether it was picked or skipped. On the last screen, a film's card reads `GET /api/films/<id>/credits` when it opens, so the run itself never waits for credits. The people the kept films share come from `GET /api/shared-people?films=<ids>`, loaded while the bracket shows; `shared/utils/shared-people.ts` ranks them (most films, then bigger parts) and names three. If nobody is shared, or it doesn't load, that section is left out.

After the last year, `shared/utils/finals.ts` takes over. It stores only the decade winners, the bracket's random draw and each match's winner, and works out the rest: which screen is next, the byes that fill round 1, and the bracket recap.

The run is saved in the browser (`app/plugins/keep-run.client.ts`), so a refresh or a closed tab keeps your place and the same draw. A refresh brings back that tab's own run; a new tab gets the latest one. `shared/utils/saved-run.ts` checks a saved run before using it, and drops one that's damaged or was started more than 150 days ago, because it holds TMDB data that may be kept for 6 months at most.

When something goes wrong:

| Problem                                      | What the player sees                                                       |
| -------------------------------------------- | -------------------------------------------------------------------------- |
| A year's films fail, or take over 10 seconds | A message and Try again. The run is kept, and Skip still works.            |
| A year's shortlist is gone from the database | Move on, which takes the year out of the run and isn't a skip.             |
| A saved run can't be used                    | The start sheet, with a line saying the last run can't be reopened.        |
| A bad address or a crash                     | The game's own error page (`app/error.vue`), with a way back to the start. |

The shared pieces are in `app/components/game/`, named after their Figma components. The pick screen has a layout for each phone height in Figma, so it fits without scrolling.

## Play numbers

The game counts seven things, to show whether it works for players. They're daily totals in the `play_counts` table. Nothing about the player is stored, and no ID follows anyone. `/numbers` shows them for the last 7 days, 30 days or all time.

| Signal                 | Counted when                                                                             |
| ---------------------- | ---------------------------------------------------------------------------------------- |
| Runs started           | The run's first shortlist appears                                                        |
| Runs finished          | The last year is kept or skipped                                                         |
| Years skipped          | Skip is pressed, with the year and genre track. Not when the year's films failed to load |
| Decade finals finished | The decade winners appear, even if no decade needed a final                              |
| Gauntlets started      | "Start the gauntlet" is pressed (or "Crown your film", with one keeper)                  |
| Gauntlets completed    | A film is crowned                                                                        |
| Play again             | "Play again" is pressed on the end-of-run screen                                         |

Each step of a run counts once, even after a refresh or an Undo: the saved run remembers what was counted. Skips and Play again count every press. A step counts on the day it happens, so a short period can include the end of a run that started before it.

`app/utils/count-play.ts` sends the counts together, 10 seconds after the first or when the player leaves the tab, and the game carries on if that fails. Plays on a Vercel preview aren't counted, because previews share the live database. Your own plays on the live site are.

A change to the table needs a run of "Load films" on `main` after the merge, because that's what applies migrations to the hosted database.

## Errors and alerts

Errors go to [Sentry](https://typarkerdev.sentry.io/issues/?project=4512692570423296), on its free plan. It emails Tyler when a new kind of problem appears on the live site, or one that was settled comes back, but not each time the same one repeats.

| What broke                                    | How Sentry hears about it                                                                                                                                                         |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The server                                    | `sentry.server.config.ts` reports every unexpected error. A 404 or a refused request isn't one                                                                                    |
| The game in a player's browser                | `app/plugins/report-errors.client.ts` reports crashes. Sentry loads 10 seconds in, or at the first error, to keep the game fast. Films that don't load are the server's to report |
| The game or its database can't be reached     | Sentry opens `/api/health/database` every 30 minutes, which fails if there's no database or no films                                                                              |
| A film refresh failed, hung, or never started | "Load films" tells Sentry when it starts and ends. Sentry expects that on the 1st of each month                                                                                   |

Each report has the error, the page, the time and the app version (the commit). `cleanReport` in `shared/utils/error-report.ts` picks what's sent and hides connection strings, tokens, emails and IP addresses in error messages. No visits, clicks, recordings or player IDs are sent. The browser does connect to Sentry to send a report, so the Sentry project is also set to never store IP addresses or the place it works out from them.

Reporting is off unless these are set:

| Setting                  | Where                    | What for                                                                               |
| ------------------------ | ------------------------ | -------------------------------------------------------------------------------------- |
| `NUXT_PUBLIC_SENTRY_DSN` | Vercel                   | Where the app sends reports. It ends up in the page, so it isn't a secret              |
| `SENTRY_AUTH_TOKEN`      | Vercel, marked sensitive | Uploads source maps during a build, so errors point at our code. It can't read reports |
| `SENTRY_DSN`             | GitHub, a variable       | The same address, for the film refresh                                                 |

Previews report too, marked `preview`, but don't send emails. If the "Load films" schedule changes, change it in `.github/scripts/report-refresh.mjs` as well. After "Delete all films", turn off the film refresh monitor in Sentry, or it emails every month.

Checking the database more often than every 30 minutes would use up Neon's free hours: each check keeps the database awake for 5 minutes, so this already takes about 30 of the 100 hours a month.

## Load the films

The loader in `server/seed/` asks TMDB for the most-voted films of each year from 1980 to 2025, works out the All Genres and Horror shortlists, and saves them with each film's title, year, poster path, genres, budget, key crew and top ten cast. Which TMDB jobs count for each crew role is in `server/seed/credits.ts`. The rules (how many films, the vote floor, the years, the tracks) are in `server/seed/rules.ts`.

**Hosted database:** on GitHub, open Actions, then "Load films", then "Run workflow" on `main`. It needs two repository secrets:

- `TMDB_KEY`: TMDB's API Read Access Token. The workflow passes it to the loader as `TMDB_TOKEN`.
- `NUXT_DATABASE_URL`: the hosted database's connection string.

**Local database:** set both names in `.env`, then run `npm run films:load`.

Either way it ends with a report of every list, how many films have each crew role, and any Horror years left out for having fewer than 5 films. It's safe to run again: films are updated in place, and films or lists that no longer qualify are removed. If anything fails, or the new data would lose more than half of a track's years, the database stays as it was.

A pull request that changes the loader also runs it twice against a throwaway database, to check it with real TMDB data, and then tries both ways of deleting films there.

### Keep the films fresh

TMDB's API terms don't allow keeping its data for more than 6 months. "Load films" also runs by itself on the 1st of each month at 14:23 UTC. Each run applies any new migrations, loads the films, then deletes film data that hasn't been refreshed in 145 days, even if the load failed. That's early enough that nothing passes 6 months before the next run, and it leaves about four failed months before the game loses its films. The run page says how old the data is, and GitHub emails about a failed run. To run just that clean-up on a local database, use `npm run films:delete-old`.

`updated_at` on `movies`, `genres` and `people` and `built_at` on `shortlists` record when each row was fetched. The rows that link them are fetched at the same time as the film or list they belong to.

GitHub turns off schedules in a public repository after 60 days without a commit, so each run also switches the workflow on again to restart that count. If it's ever off, open Actions, then "Load films", then "Enable workflow".

### Delete all TMDB data

If the TMDB license ends, all of its data has to go. On GitHub, open Actions, then "Delete all films", then "Run workflow" on `main`, and type `delete all films`. It turns "Load films" off first, so the data doesn't come back, then empties every film table. The game can't be played after that. To undo it, enable "Load films" again and run it.

Copies outside the database need a hand:

- **Vercel's cache** can go on answering with film lists for up to 25 hours. Purge it in the Vercel project's settings to end that at once.
- **Neon's restore history** keeps deleted rows until its restore window passes.
- **Runs saved in players' browsers** hold the films they kept, and posters load straight from TMDB. Take the game down if those have to stop too.

For a local database, run `npm run films:delete-all -- "delete all films"`.

## Scripts

| Command               | What it does                                             |
| --------------------- | -------------------------------------------------------- |
| `npm run dev`         | Start the dev server with hot reload                     |
| `npm run build`       | Build for production                                     |
| `npm run preview`     | Serve the production build locally                       |
| `npm run lint`        | Check code with ESLint (`lint:fix` to auto-fix)          |
| `npm run format`      | Format files with Prettier (`format:check` to check)     |
| `npm run typecheck`   | Type-check the app and server                            |
| `npm test`            | Run unit tests once (`test:watch` to keep watching)      |
| `npm run test:e2e`    | Build the game and run the browser tests                 |
| `npm run tokens`      | Rebuild `tokens.css` from the Figma snapshot             |
| `npm run db:generate` | Generate a migration from `server/db/schema.ts`          |
| `npm run db:migrate`  | Apply migrations (needs `NUXT_DATABASE_URL`)             |
| `npm run films:load`  | Load the films (needs `NUXT_DATABASE_URL`, `TMDB_TOKEN`) |

## Checks on pull requests

Every pull request runs the CI workflow in `.github/workflows/ci.yml` on GitHub Actions. It installs dependencies with `npm ci`, then runs these in order:

1. `npm run lint` (ESLint)
2. `npm run format:check` (Prettier)
3. `npm run typecheck` (TypeScript through `nuxt typecheck`)
4. `npm test` (Vitest unit tests)

If any step fails, the pull request shows a red X on the "Lint, type check and unit tests" check, and the log names the failing step. Run the same four commands locally to reproduce it before pushing. The workflow also runs on `main` after each merge.

A second job, "Browser tests", runs `npm run test:e2e` at the same time, on one machine for the desktop size and another for the phone size. When one fails, the run's page on GitHub has a `browser-test-report-desktop` or `browser-test-report-phone` download with a step-by-step trace of each failed test.

A browser test that fails gets one more try, and the check stays green if that one passes. "List retried tests" then names those tests in a comment on the pull request, so a green check doesn't hide them. A test that shows up there in two separate runs gets a Jira ticket labeled `bug`.

## Where it's hosted

The game is meant to be played at https://www.tylerparkerdev.com/last-frame-standing. It is its own Vercel project. The portfolio site ([tylerparker-dev-dotcom](https://github.com/typarkerdev-dotcom/tylerparker-dev-dotcom)) passes every address under `/last-frame-standing` on to it with a rewrite in its `vercel.json`. The address bar stays on the portfolio, and no frame is involved.

The way back is a "Portfolio" link in the top bar of the start and end-of-run screens, and a link in the footer of every page. Both use the full address in `shared/utils/portfolio.ts`, because `/` is the game itself everywhere but on the portfolio.

So builds on Vercel put every address under `/last-frame-standing/` (`app.baseURL` in `nuxt.config.ts`), and `vercel.json` sends `/` there on the game's own address and on previews. Locally the game stays at `/`.

Nuxt adds that path to links, `useFetch`, and `url()` in CSS. It doesn't for a file from `public/` in a bound `:src` or `useHead`, so use `publicFile()` from `app/utils/public-file.ts` there. `test/e2e/portfolio-path.spec.ts` fails if anything loads from outside the path.

## Browser tests

The Playwright tests in `test/e2e/` play the built game in Chromium, at a desktop size and a phone size: starting a run, keeping and skipping films, the reveal, Undo, a refresh, the decade finals, the gauntlet, the end-of-run screen and the tutorial. Every test but the tutorial's own starts in a browser that has already seen it.

```bash
npx playwright install chromium   # once
npm run test:e2e
```

`accessibility.spec.ts` scans every screen with [axe](https://github.com/dequelabs/axe-core), plays a run by keyboard alone, and checks reduced motion and 400% zoom. [docs/accessibility.md](docs/accessibility.md) has what the first check of the game found.

They need no database or keys. `test/e2e/server.ts` starts the game on a throwaway in-memory Postgres (PGlite), filled with the made-up films in `test/e2e/films.ts`. Posters are a stand-in image, and a test fails if the page asks any other site for something, so nothing calls TMDB. `test/e2e/game.ts` has the shared moves, such as `game.keep('Harbor 1992')`; it waits half a second before each tap, because the game ignores faster ones. Eight tests run at once, since they mostly wait, and each of the eight counts as its own visitor to the game's request limit.

## Security scans

The workflow in `.github/workflows/security.yml` runs these checks on every pull request, on `main` after each merge, and every Monday at 14:00 UTC. The outside scan of the live site is the exception: it only runs on Mondays and by hand. You can also start it by hand from the Actions tab ("Run workflow").

| Check                        | What it looks at                                                                                                                        | When it fails                                                                                          |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Dependency audit (npm audit) | Every package in `package-lock.json`, direct or nested, against npm's advisories                                                        | A package has a known high or critical vulnerability. Moderate and low ones only show in the log.      |
| Secret scan (gitleaks)       | The code and the whole git history, for API keys, tokens, passwords and the like                                                        | Something that looks like a secret was committed, even if a later commit deleted it.                   |
| Code scan (Semgrep)          | Our TypeScript, Vue components and workflows, against Semgrep's public rules and our own in `.semgrep/`                                 | A high-severity finding. Medium and low ones only show in the log.                                     |
| Built site                   | The security headers, the rate limit, odd API addresses, and whether server settings reach the browser                                  | Any of its tests in `test/built` fails.                                                                |
| Outside scan (OWASP ZAP)     | What the running game sends back: headers, the page policy, cookies, leaked details. One job scans the built game, another the live one | A medium or high finding, or a page that doesn't answer as expected. Low ones only show in the report. |

What to do when one fails:

- **Dependency audit:** open the log to see the package and advisory. Run `npm audit` locally for the same report. `npm audit fix` updates what can be updated without breaking changes; if the fix needs a newer version of a package we depend on, that's its own pull request.
- **Secret scan:** the log names the file, line and commit but hides the value. Treat the key as leaked: revoke it with its provider and make a new one first, then remove it from the code. Deleting the line alone isn't enough, because the old commit still holds it.
- **Code scan:** the log names the rule, file and line, with a link that explains it. A path starting with `vue-scripts/` is a component: `vue-scripts/app/app.vue.ts` line 5 is `app/app.vue` line 5. Fix the code, or if the rule is wrong there, add `// nosemgrep: <rule id>` to the line with the reason beside it.
- **Built site:** run `npm run build`, then `npm run test:built`.
- **Outside scan:** the report is on the run's summary page. Fix the finding, or if we accept it, add it to `alertFilters` in `.zap/baseline.yaml` with the reason and note it in `docs/security.md`. If the log says "Difference in response code values", a page is down or has moved. To scan a copy on your own machine (Linux, with Docker), start the game and run `.github/scripts/zap-scan.sh http://127.0.0.1:3000`.

GitHub Actions in the workflows are pinned to exact commits. To update one, replace the commit with the new version's and keep the version in the comment.

[docs/security.md](docs/security.md) has the threat model, the OWASP ASVS Level 1 checklist, how the headers and rate limits work, and what the scans have found and how each was fixed.

`package.json` has one override: it makes `@mapbox/node-pre-gyp` (pulled in by Nuxt's build tools) use `tar` 8, which fixes high-severity `tar` advisories that its own `tar ^7` range can't reach. Remove it once that package depends on `tar` 8 itself.

Dependabot alerts are also on in the repo settings, so GitHub flags new advisories on the Security tab between runs.

## Project layout

```text
app/            Vue pages and components (the game UI)
server/api/     API routes, one file per endpoint
server/db/      Drizzle schema (see docs/data-model.md) and the queries the API uses
server/seed/    The film loader (see Load the films)
drizzle/        Database migrations generated from the schema
shared/utils/   Plain TypeScript used by both the app and the server
docs/           Design notes, such as the data model and design tokens
design/         Snapshot of the Figma design tokens (see docs/design-tokens.md)
test/unit/      Vitest unit tests
test/e2e/       Playwright browser tests
public/         Static files served as-is
```

## Environment variables

Copy `.env.example` to `.env`. Never commit `.env`.

| Name                | Used for                                                                            |
| ------------------- | ----------------------------------------------------------------------------------- |
| `NUXT_DATABASE_URL` | Postgres connection string, used by the app, `db:migrate` and the `films:` commands |
| `TMDB_TOKEN`        | TMDB's API Read Access Token, used by `films:load`                                  |

The hosted database's connection string belongs in Vercel's environment variables and the repository's GitHub Actions secrets, never in the code.

## Design tokens

Colors, spacing, radius, borders, type and shadows come from the Figma design system as CSS variables, such as `--lfs-color-bg-canvas` and `--lfs-space-4`. They are generated into `app/assets/css/tokens.css` from a Figma snapshot in `design/figma-tokens.json`; run `npm run tokens` after refreshing the snapshot. [docs/design-tokens.md](docs/design-tokens.md) explains the names and how to update them.

## Data credits

Movie data comes from TMDB. Facts from Wikipedia come in a later release. The wording follows the terms notes in SCRUM-70, and lives in `shared/utils/credits.ts` (unit tests in `test/unit/credits.test.ts` keep it word for word).

- **Footer (every page):** the TMDB logo, linked to TMDB, with TMDB's required notice that it doesn't endorse the game, plus a link to the Credits page.
- **Credits page (`/credits`):** the TMDB credit and notice.
- **TMDB logo:** `public/tmdb-logo.svg` is TMDB's official logo from its [Logos & Attribution page](https://www.themoviedb.org/about/logos-attribution), used unchanged. It shows 1.5rem tall, smaller than the Last Frame Standing title, as TMDB's terms ask.
- **Wikipedia credit:** not shown yet, because the game has no facts. The site-wide line and links are ready in `shared/utils/credits.ts`; they go on the Credits page with the facts work, along with each fact's own source link and license line.
