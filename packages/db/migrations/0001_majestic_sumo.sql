CREATE TYPE "public"."scryfall_import_run_status" AS ENUM('QUEUED', 'RUNNING', 'FINISHED', 'FAILED');--> statement-breakpoint
ALTER TABLE "scryfall_import_runs" RENAME COLUMN "completed_at" TO "ended_at";--> statement-breakpoint
ALTER TABLE "scryfall_import_runs" ALTER COLUMN "status" SET DATA TYPE "public"."scryfall_import_run_status" USING "status"::"public"."scryfall_import_run_status";--> statement-breakpoint
ALTER TABLE "scryfall_import_runs" ALTER COLUMN "started_at" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "scryfall_import_runs" ALTER COLUMN "started_at" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "scryfall_import_runs" ADD COLUMN "scheduled_at" timestamp with time zone NOT NULL;--> statement-breakpoint
ALTER TABLE "scryfall_import_runs" DROP COLUMN "source_uri";--> statement-breakpoint
ALTER TABLE "scryfall_import_runs" ADD CONSTRAINT "scryfall_import_runs_lifecycle_check" CHECK ((
      ("scryfall_import_runs"."status" = 'QUEUED' AND "scryfall_import_runs"."started_at" IS NULL AND "scryfall_import_runs"."ended_at" IS NULL)
      OR ("scryfall_import_runs"."status" = 'RUNNING' AND "scryfall_import_runs"."started_at" IS NOT NULL AND "scryfall_import_runs"."ended_at" IS NULL)
      OR ("scryfall_import_runs"."status" IN ('FINISHED', 'FAILED') AND "scryfall_import_runs"."ended_at" IS NOT NULL)
    ));