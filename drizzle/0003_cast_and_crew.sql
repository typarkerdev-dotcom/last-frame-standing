CREATE TABLE "movie_credits" (
	"movie_id" integer NOT NULL,
	"role" text NOT NULL,
	"position" smallint NOT NULL,
	"person_id" integer NOT NULL,
	CONSTRAINT "movie_credits_movie_id_role_position_pk" PRIMARY KEY("movie_id","role","position"),
	CONSTRAINT "movie_credits_person_unique" UNIQUE("movie_id","role","person_id"),
	CONSTRAINT "movie_credits_role_check" CHECK ("movie_credits"."role" in ('director', 'writer', 'cinematographer', 'composer', 'editor', 'cast')),
	CONSTRAINT "movie_credits_position_check" CHECK ("movie_credits"."position" >= 1)
);
--> statement-breakpoint
CREATE TABLE "people" (
	"id" integer PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "movie_credits" ADD CONSTRAINT "movie_credits_movie_id_movies_id_fk" FOREIGN KEY ("movie_id") REFERENCES "public"."movies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "movie_credits" ADD CONSTRAINT "movie_credits_person_id_people_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "movie_credits_person_idx" ON "movie_credits" USING btree ("person_id","movie_id");