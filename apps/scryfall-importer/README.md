# Scryfall importer

The Scryfall importer is a Cloudflare Worker that forwards import requests to a container responsible for coordinating database import runs.

## Routes

Container HTTP handlers live in `container/routes`. A handler's path mirrors its HTTP endpoint:

- `GET /health` → `container/routes/health/get.ts`
- `POST /imports` → `container/routes/imports/post.ts`

Use lowercase directory names for URL path segments and name each handler after its HTTP method. For example, add a `DELETE /imports/:id` handler at `container/routes/imports/:id/delete.ts`.

`container/server.ts` should remain limited to constructing the Hono app and registering route handlers; place endpoint-specific logic in its corresponding route file.
