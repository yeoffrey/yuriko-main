import { Hono } from 'hono';
import { getHealth } from './routes/health/get';
import { postImport } from './routes/imports/post';

const app = new Hono();

app.get('/health', getHealth);
app.post('/imports', postImport);

Bun.serve({
  fetch: app.fetch,
  hostname: '0.0.0.0',
  port: 8080
});
