import { DurableObject } from 'cloudflare:workers';
import { Hono } from 'hono';

const CONTAINER_PORT = 8080;
const INACTIVITY_TIMEOUT_MS = 5 * 60 * 1000;
const COORDINATOR_NAME = 'scryfall-importer';
const SCHEDULED_AT_HEADER = 'x-yuriko-import-scheduled-at';

export class ScryfallImportCoordinator extends DurableObject<Env> {
  private starting: Promise<void> | undefined;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);

    if (ctx.container?.running) {
      void ctx.blockConcurrencyWhile(() =>
        ctx.container!.setInactivityTimeout(INACTIVITY_TIMEOUT_MS)
      );
    }
  }

  async fetch(request: Request): Promise<Response> {
    this.starting ??= this.startAndWaitForPort().finally(() => {
      this.starting = undefined;
    });
    await this.starting;

    const url = new URL(request.url);
    url.protocol = 'http:';
    url.host = 'container';

    const forwarded = new Request(url, request);
    forwarded.headers.delete('host');

    return this.ctx.container!.getTcpPort(CONTAINER_PORT).fetch(forwarded);
  }

  private async startAndWaitForPort(): Promise<void> {
    const container = this.ctx.container!;

    if (!container.running) {
      container.start({
        image: container.images.base,
        instance: 'lite',
        enableInternet: true,
        env: {
          DATABASE_URL: this.env.DATABASE_URL
        }
      });
    }

    await container.setInactivityTimeout(INACTIVITY_TIMEOUT_MS);

    const port = container.getTcpPort(CONTAINER_PORT);
    for (let attempt = 0; attempt < 100; attempt += 1) {
      try {
        const response = await port.fetch('http://container/health', {
          signal: AbortSignal.timeout(1_000)
        });
        await response.body?.cancel();

        if (response.ok) return;
      } catch {
        // The HTTP server may not be listening yet.
      }

      await scheduler.wait(200);
    }

    throw new Error(
      `Importer container did not become ready on port ${CONTAINER_PORT}`
    );
  }
}

const app = new Hono<{ Bindings: Env }>();

app.get('/', (c) =>
  c.json({
    service: 'yuriko-scryfall-importer',
    status: 'ok',
    importer: 'container-ready'
  })
);

app.get('/health', (c) => c.json({ status: 'ok' }));

app.post('/imports', async (c) => {
  const secret = c.env.IMPORT_TRIGGER_SECRET;
  const authorization = c.req.header('authorization');

  if (!secret) {
    return c.json({ error: 'Import trigger is not configured.' }, 503);
  }

  if (authorization !== `Bearer ${secret}`) {
    return c.json({ error: 'Unauthorized.' }, 401);
  }

  return c.env.IMPORT_COORDINATOR.getByName(COORDINATOR_NAME).fetch(
    new Request(c.req.raw, {
      headers: withImportMetadata(c.req.raw.headers, 'manual', new Date())
    })
  );
});

export default {
  fetch: app.fetch,

  async scheduled(controller, env, ctx): Promise<void> {
    const request = new Request('https://importer.internal/imports', {
      method: 'POST',
      headers: withImportMetadata(
        undefined,
        'cron',
        new Date(controller.scheduledTime)
      )
    });

    ctx.waitUntil(
      env.IMPORT_COORDINATOR.getByName(COORDINATOR_NAME)
        .fetch(request)
        .then((response) => response.body?.cancel())
    );
  }
} satisfies ExportedHandler<Env>;

function withImportMetadata(
  headers: HeadersInit | undefined,
  source: 'cron' | 'manual',
  scheduledAt: Date
): Headers {
  const nextHeaders = new Headers(headers);
  nextHeaders.set('x-yuriko-import-trigger', source);
  nextHeaders.set(SCHEDULED_AT_HEADER, scheduledAt.toISOString());
  return nextHeaders;
}
