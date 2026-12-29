import { scryfallImportRuns } from '@yuriko/db/schema';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import type { Context } from 'hono';

const SCHEDULED_AT_HEADER = 'x-yuriko-import-scheduled-at';
const databaseUrl = process.env.DATABASE_URL;
const db = databaseUrl ? drizzle(databaseUrl) : undefined;

export async function postImport(c: Context) {
  if (!db) {
    return c.json({ error: 'DATABASE_URL is not configured.' }, 503);
  }

  const scheduledAt = parseScheduledAt(c.req.header(SCHEDULED_AT_HEADER));
  if (!scheduledAt) {
    return c.json({ error: `Invalid ${SCHEDULED_AT_HEADER} header.` }, 400);
  }

  const runId = crypto.randomUUID();
  let runCreated = false;

  try {
    await db.insert(scryfallImportRuns).values({
      id: runId,
      status: 'QUEUED',
      scheduledAt
    });
    runCreated = true;

    await db
      .update(scryfallImportRuns)
      .set({ status: 'RUNNING', startedAt: sql`now()` })
      .where(
        and(
          eq(scryfallImportRuns.id, runId),
          eq(scryfallImportRuns.status, 'QUEUED')
        )
      );

    // Scryfall synchronization will be performed here.

    await db
      .update(scryfallImportRuns)
      .set({ status: 'FINISHED', endedAt: sql`now()` })
      .where(
        and(
          eq(scryfallImportRuns.id, runId),
          eq(scryfallImportRuns.status, 'RUNNING')
        )
      );

    return c.json(
      {
        accepted: true,
        runId,
        status: 'FINISHED',
        trigger: c.req.header('x-yuriko-import-trigger') ?? 'unknown'
      },
      202
    );
  } catch (error) {
    if (runCreated) {
      try {
        await db
          .update(scryfallImportRuns)
          .set({ status: 'FAILED', endedAt: sql`now()` })
          .where(
            and(
              eq(scryfallImportRuns.id, runId),
              inArray(scryfallImportRuns.status, ['QUEUED', 'RUNNING'])
            )
          );
      } catch (finalizationError) {
        console.error('Unable to mark Scryfall import run as failed', {
          runId,
          error: formatError(finalizationError)
        });
      }
    }

    console.error('Scryfall import run failed', {
      runId,
      error: formatError(error)
    });
    return c.json({ error: 'Scryfall import failed.', runId }, 500);
  }
}

function parseScheduledAt(value: string | undefined): Date | undefined {
  if (!value) return undefined;

  const scheduledAt = new Date(value);
  return Number.isNaN(scheduledAt.getTime()) ? undefined : scheduledAt;
}

function formatError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
