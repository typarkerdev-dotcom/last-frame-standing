CREATE TABLE "play_counts" (
	"day" date DEFAULT (now() at time zone 'America/Los_Angeles')::date NOT NULL,
	"signal" text NOT NULL,
	"track" text,
	"year" smallint,
	"count" integer NOT NULL,
	CONSTRAINT "play_counts_day_signal_track_year_unique" UNIQUE NULLS NOT DISTINCT("day","signal","track","year"),
	CONSTRAINT "play_counts_count_check" CHECK ("play_counts"."count" > 0)
);
