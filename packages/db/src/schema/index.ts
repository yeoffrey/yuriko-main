import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'

/**
 * Records importer runs. Future Better Auth and application tables also live
 * in this shared schema package.
 */
export const scryfallImportRuns = pgTable('scryfall_import_runs', {
  id: uuid('id').defaultRandom().primaryKey(),
  status: text('status').notNull(),
  sourceUri: text('source_uri'),
  startedAt: timestamp('started_at', { withTimezone: true }).defaultNow().notNull(),
  completedAt: timestamp('completed_at', { withTimezone: true }),
})
