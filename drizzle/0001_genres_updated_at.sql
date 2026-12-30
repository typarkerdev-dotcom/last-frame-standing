ALTER TABLE "genres" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
-- The genres already stored were fetched with the films, not when this runs.
UPDATE "genres" SET "updated_at" = coalesce((SELECT min("updated_at") FROM "movies"), now());
