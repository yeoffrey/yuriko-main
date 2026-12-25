import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'

import * as schema from './schema/index.ts'

/** Creates a Node.js/PostgreSQL client for migrations and importer tooling. */
export function createNodeDatabase(connectionString: string) {
  const client = postgres(connectionString)
  return drizzle(client, { schema })
}
