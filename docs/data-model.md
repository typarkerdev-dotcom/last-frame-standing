# Data model

The database holds what the All Genres and Horror shortlists need, plus anonymous [play counts](#play-counts). A seed script fills the film tables from TMDB ahead of time, and players only read those. Each year's shortlist is cached at the edge, so the database is read only when the cache is cold.

The schema lives in [`server/db/schema.ts`](../server/db/schema.ts). The migration that creates these tables is in [`drizzle/`](../drizzle).

## Diagram

```mermaid
erDiagram
    movies ||--o{ movie_genres : "has"
    genres ||--o{ movie_genres : "tags"
    genres |o--o{ shortlists : "track (empty = All Genres)"
    movies ||--o{ movie_credits : "made by"
    people ||--o{ movie_credits : "worked on"
    shortlists ||--|{ shortlist_movies : "lists"
    movies ||--o{ shortlist_movies : "appears on"

    movies {
        int id PK
        int tmdb_id UK
        text title
        smallint release_year "indexed"
        date release_date
        text director
        text poster_path
        smallint runtime_minutes
        int vote_count
        real vote_average
        bigint budget_usd "empty = not reported, never 0"
        timestamptz updated_at "last fetched"
    }
    genres {
        int id PK "TMDB genre id"
        text name
        text slug UK
        bool is_track
        timestamptz updated_at "last fetched"
    }
    movie_genres {
        int movie_id PK, FK
        int genre_id PK, FK "indexed"
    }
    people {
        int id PK "TMDB person id"
        text name
        timestamptz updated_at "last fetched"
    }
    movie_credits {
        int movie_id PK, FK
        text role PK "director, writer, cinematographer, composer, editor or cast"
        smallint position PK "1 is first"
        int person_id FK "indexed"
    }
    shortlists {
        int id PK
        smallint year
        int genre_id FK "empty = All Genres"
        text rules_version
        timestamptz built_at "last fetched"
    }
    play_counts {
        date day "unique with signal, track and year"
        text signal
        text track "only for skips"
        smallint year "only for skips"
        int count
    }
    shortlist_movies {
        int shortlist_id PK, FK
        int movie_id PK, FK
        smallint rank "1 to 6"
    }
```

GitHub draws this diagram on the page. For the case study's Build section it can be exported as an image from any Mermaid viewer.

## Tables

| Table              | Holds                                       | Notes                                                                                  |
| ------------------ | ------------------------------------------- | -------------------------------------------------------------------------------------- |
| `movies`           | One row per film                            | `tmdb_id` is unique, so re-running the seed updates rows instead of adding duplicates. |
| `genres`           | TMDB's full genre list                      | Keyed by TMDB's own genre id. `is_track` is set only for Horror for now.               |
| `movie_genres`     | Every genre each film has                   | TMDB marks no main genre, so a film counts in every genre it lists.                    |
| `people`           | Everyone credited on a stored film, once    | Keyed by TMDB's own person id, because two people can share a name.                    |
| `movie_credits`    | Who did what on each film                   | See [Cast and crew](#cast-and-crew).                                                   |
| `shortlists`       | The films offered for one year on one track | One list per year and track. An empty `genre_id` is All Genres.                        |
| `shortlist_movies` | The films on a shortlist                    | `rank` is the stored order, 1 to 6. The pick screen shuffles them for display.         |
| `play_counts`      | Daily totals of what happens in the game    | See [Play counts](#play-counts).                                                       |

## How it follows the shortlist rules

The rules are in backlog item LFS-38.

- **Top 6 per year and track:** `shortlist_movies.rank` runs 1 to 6, and a database check enforces it.
- **1980 to 2025:** the seed builds lists for those years. The schema doesn't fix the range, so a new year can be added each January without a change.
- **All Genres and Horror:** All Genres is a list with an empty genre. Horror is the one genre with `is_track` set. Adding Comedy or Science Fiction later means setting that flag and re-running the seed, with no schema change.
- **Horror years with fewer than 5 films:** that year simply has no Horror list, which is how the run knows to skip it.
- **Ranking and eligibility:** `vote_count`, `vote_average`, `runtime_minutes` and `poster_path` are stored, so the seed can apply the rules and they can be checked later.
- **Rules version:** each list records the rules version that built it, so a rules change can be spotted and rebuilt.

## How old the data is

TMDB's terms limit stored data to 6 months. `movies.updated_at`, `genres.updated_at`, `people.updated_at` and `shortlists.built_at` record when each row was last fetched. `movie_genres`, `movie_credits` and `shortlist_movies` have no date of their own, because they're always fetched and replaced with their film or list. A monthly job refreshes everything and deletes what it couldn't refresh in time; see "Keep the films fresh" in the [README](../README.md).

A later table that holds TMDB data needs a fetched date too, and a place in `server/seed/retention.ts`.

## Runs and brackets

Runs aren't in the database. There are no accounts in v1, so a run lives in the player's browser (for 150 days at most): the `Run` type in [`shared/utils/run.ts`](../shared/utils/run.ts), with its bracket (the draw order and each match's winner) in the `Finals` type in [`shared/utils/finals.ts`](../shared/utils/finals.ts). Byes and rounds are worked out from the draw, so they aren't stored.

## Play counts

`play_counts` is the one table players add to. It has one row per day and thing counted, such as "3 runs started on December 30", with no row for a player, a visit or a run. The signals are in [`shared/utils/signals.ts`](../shared/utils/signals.ts), and "Play numbers" in the [README](../README.md) says what each one means.

- `day` is the day in Pacific time.
- `track` and `year` are filled only for a skipped year. The track is a slug, not a link to `genres`, so the counts outlive the film data.
- It holds no TMDB data, so the film refresh and "Delete all films" leave it alone.

## Budgets

TMDB reports an unknown budget as `0`. The seed stores it as empty instead, and a database check stops `0` or a negative amount from being saved. The app shows "Budget not reported" when it's empty. Amounts are whole US dollars as reported, not adjusted for inflation.

## Cast and crew

`movie_credits` holds each film's directors, writers, cinematographers, composers, editors and ten top-billed cast members.

- **Several roles:** someone who wrote and directed a film has a row for each. Within one role they count once, even if TMDB lists them for two jobs or two characters.
- **Order:** `position` starts at 1 in each role. For cast it's the billing order, so the top three billed are positions 1 to 3.
- **Missing roles:** when TMDB has nobody for a role, the film has no row for it. The load report counts those films and names them.
- **Writers** are TMDB's "Writer" and "Screenplay" jobs. The author of the book behind a film isn't one. The jobs for each role are in [`server/seed/credits.ts`](../server/seed/credits.ts).
- **Directors on screen:** `movies.director` still holds the names as one line of text, which the game shows. It's written from the same TMDB answer.

A person no stored film needs any more is deleted by the next load.

## Loading one year and one track

The pick screen asks for one year on one track. That's a single lookup on the `shortlists` unique index (`year`, `genre_id`), then its films through `shortlist_movies`. Other indexes:

- `movies.release_year`, for the seed to read a year's films.
- `movie_genres (genre_id, movie_id)`, for finding a genre's films.
- `movie_credits (person_id, movie_id)`, for finding everything someone worked on.
- `shortlists (genre_id, year)`, for loading a whole track across its years.

The unique index on `shortlists` treats an empty genre as one value (`NULLS NOT DISTINCT`), so each year has only one All Genres list. This needs Postgres 15 or later, which current hosted Postgres plans run.

## Coming later

- **Facts and their sources:** a `facts` table and a `sources` table for the Wikipedia link and credit text, added with the fact generation item (LFS-9).
