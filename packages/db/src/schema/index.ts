import { sql } from "drizzle-orm";
import { check, pgEnum, pgTable, timestamp, uuid } from "drizzle-orm/pg-core";

/**
 * Records importer runs. Future Better Auth and application tables also live
 * in this shared schema package.
 */
export const scryfallImportRunStatus = pgEnum("scryfall_import_run_status", [
  "QUEUED",
  "RUNNING",
  "FINISHED",
  "FAILED",
]);

export const scryfallImportRuns = pgTable(
  "scryfall_import_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    status: scryfallImportRunStatus("status").notNull(),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }),
    endedAt: timestamp("ended_at", { withTimezone: true }),
  },
  (table) => [
    check(
      "scryfall_import_runs_lifecycle_check",
      sql`(
      (${table.status} = 'QUEUED' AND ${table.startedAt} IS NULL AND ${table.endedAt} IS NULL)
      OR (${table.status} = 'RUNNING' AND ${table.startedAt} IS NOT NULL AND ${table.endedAt} IS NULL)
      OR (${table.status} IN ('FINISHED', 'FAILED') AND ${table.endedAt} IS NOT NULL)
    )`,
    ),
  ],
);
