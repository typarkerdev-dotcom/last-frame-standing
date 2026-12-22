# Data model

The game reads movie data that a seed script loads ahead of time: movies, genres and budgets from TMDB, and post-pick facts that AI writes from Wikipedia. Players never write to these tables, and each year's shortlist is cached at the edge, so the database is only read when the cache is cold.

The schema lives in [`server/db/schema.ts`](../server/db/schema.ts). No database exists yet; the schema is written first so it can be reviewed before any sign-up.

## Diagram

```mermaid
erDiagram
    movies ||--o{ movie_genres : "has"
    genres ||--o{ movie_genres : "tags"
    movies ||--o| budgets : "has at most one"
    movies ||--o{ facts : "has"
    sources ||--o{ facts : "backs"
    sources ||--o{ budgets : "backs"
    genres |o--o{ shortlists : "track (empty = All Genres)"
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
        int vote_count
        real vote_average
        enum fact_status "pending, ready, none"
    }
    genres {
        int id PK "TMDB genre id"
        text name
        text slug UK
        bool is_track
    }
    movie_genres {
        int movie_id PK, FK
        int genre_id PK, FK "indexed with movie_id"
    }
    budgets {
        int movie_id PK, FK
        bigint amount_usd "empty = not reported, never 0"
        int source_id FK
        timestamptz checked_at
    }
    facts {
        int id PK
        int movie_id FK
        smallint position "unique per movie"
        text body
        int source_id FK "required"
        timestamptz checked_at "hand spot-check"
    }
    sources {
        int id PK
        enum kind "tmdb, wikipedia"
        text url
        text title
        text credit_text
        text license
        bigint revision_id
    }
    shortlists {
        int id PK
        smallint year
        int genre_id FK "empty = All Genres"
        text rule_version
    }
    shortlist_movies {
        int shortlist_id PK, FK
        int movie_id PK, FK
        smallint position "unique per list"
    }
```

GitHub draws this diagram on the page. For the case study's Build section it can be exported as an image from any Mermaid viewer.

## Tables

| Table              | Holds                                       | Notes                                                                                                                              |
| ------------------ | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `movies`           | One row per film                            | `tmdb_id` is unique, so re-running the loader updates rows instead of adding duplicates. `release_year` is the year the game uses. |
| `genres`           | TMDB's genre list                           | Keyed by TMDB's own genre id. `is_track` marks the genres offered as genre tracks.                                                 |
| `movie_genres`     | Which genres each film has                  | A film can have several genres.                                                                                                    |
| `budgets`          | A film's production budget                  | See "Budgets" below.                                                                                                               |
| `facts`            | Post-pick facts, two or three per film      | `source_id` is required, so a fact can't exist without its link and credit. `checked_at` records the hand spot-check.              |
| `sources`          | A page data came from, with its credit line | Wikipedia sources keep the revision id, so the credit points at the version that was read. One article can back several facts.     |
| `shortlists`       | The films offered for one year on one track | One list per year and track. An empty `genre_id` is the All Genres track. `rule_version` says which shortlist rule built the list. |
| `shortlist_movies` | The films on a shortlist, in order          | `position` is the order on the pick screen.                                                                                        |

## Budgets

TMDB often has no budget, and it reports a missing one as `0`. The loader stores it differently so the app never shows "$0":

- **Reported:** a `budgets` row with `amount_usd` in whole US dollars, as reported, not adjusted for inflation.
- **Checked, not reported:** a `budgets` row with an empty `amount_usd`.
- **Not checked yet:** no `budgets` row.

The app shows "Budget not reported" for the last two. A database check stops `0` or a negative amount from being saved.

## Facts and credits

Each fact points at a `sources` row, which holds the link back to the Wikipedia article, its revision, the license and the exact credit text the app shows. A film whose article had nothing to write facts from is marked `fact_status = 'none'` so the generator skips it on later runs and the app knows to show no fact.

## Loading one year and one genre

The pick screen asks for one year on one track. That is a single lookup on the `shortlists` unique index (`year`, `genre_id`), then the films through `shortlist_movies`. Other indexes:

- `movies.release_year`, for the loader and shortlist builder to read a year's films.
- `movie_genres (genre_id, movie_id)`, for finding a genre's films.
- `shortlists (genre_id, year)`, for loading a whole genre track across its years.

The unique index on `shortlists` treats an empty genre as one value (`NULLS NOT DISTINCT`), so there is only one All Genres list per year. This needs Postgres 15 or later, which current hosted Postgres plans run.

## Open questions

These wait on the shortlist rules (LFS-38), and the schema leaves room for any answer:

- **How many films per year:** five or six. Nothing in the schema fixes the count.
- **Which years:** no year range is fixed; `release_year` only has to be a real year.
- **Which genres are tracks:** set with `genres.is_track`, not a code change.
- **Too few films in a genre's year:** the list can simply have fewer rows. If the rule instead borrows films from nearby years or skips the year, that needs no new table, but a skipped year might want a flag on `shortlists`.
- **Ranking:** `vote_count` and `vote_average` are stored. If the rule ranks by something else, such as popularity, that is one more column.

Also still open:

- **Budget source:** budgets are planned to come from TMDB. If some come from Wikipedia instead, `budgets.source_id` already allows it.
- **Migrations:** the first migration is generated with `npm run db:generate` once this schema is agreed, and applied when a database exists.
