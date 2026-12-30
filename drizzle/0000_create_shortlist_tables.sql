CREATE TABLE "genres" (
	"id" integer PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"is_track" boolean DEFAULT false NOT NULL,
	CONSTRAINT "genres_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "movie_genres" (
	"movie_id" integer NOT NULL,
	"genre_id" integer NOT NULL,
	CONSTRAINT "movie_genres_movie_id_genre_id_pk" PRIMARY KEY("movie_id","genre_id")
);
--> statement-breakpoint
CREATE TABLE "movies" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "movies_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"tmdb_id" integer NOT NULL,
	"title" text NOT NULL,
	"release_year" smallint NOT NULL,
	"release_date" date,
	"director" text,
	"poster_path" text,
	"runtime_minutes" smallint,
	"vote_count" integer DEFAULT 0 NOT NULL,
	"vote_average" real,
	"budget_usd" bigint,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "movies_tmdb_id_unique" UNIQUE("tmdb_id"),
	CONSTRAINT "movies_release_year_check" CHECK ("movies"."release_year" between 1880 and 2100),
	CONSTRAINT "movies_vote_count_check" CHECK ("movies"."vote_count" >= 0),
	CONSTRAINT "movies_budget_positive_check" CHECK ("movies"."budget_usd" is null or "movies"."budget_usd" > 0)
);
--> statement-breakpoint
CREATE TABLE "shortlist_movies" (
	"shortlist_id" integer NOT NULL,
	"movie_id" integer NOT NULL,
	"rank" smallint NOT NULL,
	CONSTRAINT "shortlist_movies_shortlist_id_movie_id_pk" PRIMARY KEY("shortlist_id","movie_id"),
	CONSTRAINT "shortlist_movies_rank_unique" UNIQUE("shortlist_id","rank"),
	CONSTRAINT "shortlist_movies_rank_check" CHECK ("shortlist_movies"."rank" between 1 and 6)
);
--> statement-breakpoint
CREATE TABLE "shortlists" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "shortlists_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"year" smallint NOT NULL,
	"genre_id" integer,
	"rules_version" text NOT NULL,
	"built_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "shortlists_year_genre_unique" UNIQUE NULLS NOT DISTINCT("year","genre_id")
);
--> statement-breakpoint
ALTER TABLE "movie_genres" ADD CONSTRAINT "movie_genres_movie_id_movies_id_fk" FOREIGN KEY ("movie_id") REFERENCES "public"."movies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "movie_genres" ADD CONSTRAINT "movie_genres_genre_id_genres_id_fk" FOREIGN KEY ("genre_id") REFERENCES "public"."genres"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shortlist_movies" ADD CONSTRAINT "shortlist_movies_shortlist_id_shortlists_id_fk" FOREIGN KEY ("shortlist_id") REFERENCES "public"."shortlists"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shortlist_movies" ADD CONSTRAINT "shortlist_movies_movie_id_movies_id_fk" FOREIGN KEY ("movie_id") REFERENCES "public"."movies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shortlists" ADD CONSTRAINT "shortlists_genre_id_genres_id_fk" FOREIGN KEY ("genre_id") REFERENCES "public"."genres"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "movie_genres_genre_idx" ON "movie_genres" USING btree ("genre_id","movie_id");--> statement-breakpoint
CREATE INDEX "movies_release_year_idx" ON "movies" USING btree ("release_year");--> statement-breakpoint
CREATE INDEX "shortlist_movies_movie_idx" ON "shortlist_movies" USING btree ("movie_id");--> statement-breakpoint
CREATE INDEX "shortlists_genre_year_idx" ON "shortlists" USING btree ("genre_id","year");