import { fileURLToPath } from 'node:url';
import { config } from 'dotenv';
import { defineConfig } from 'drizzle-kit';

// Local development and one-off migration credentials live at the workspace root.
// Environment-provided values take precedence, so CI can supply DATABASE_URL directly.
config({ path: fileURLToPath(new URL('../../.dev.vars', import.meta.url)) });

const databaseUrl = process.env.DATABASE_URL;

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/schema/index.ts',
  out: './migrations',
  ...(databaseUrl ? { dbCredentials: { url: databaseUrl } } : {})
});
