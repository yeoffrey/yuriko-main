import { Hono } from 'hono'

const app = new Hono()

app.get('/health', (c) => c.json({ status: 'ok' }))

app.post('/imports', (c) =>
  c.json(
    {
      accepted: true,
      status: 'not-implemented',
      trigger: c.req.header('x-yuriko-import-trigger') ?? 'unknown',
    },
    202,
  ),
)

Bun.serve({
  fetch: app.fetch,
  hostname: '0.0.0.0',
  port: 8080,
})
