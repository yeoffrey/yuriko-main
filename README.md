# Yuriko

A pnpm workspace containing two Cloudflare applications and shared packages.

| Workspace | Purpose |
| --- | --- |
| `apps/api` | Hono API Worker. Better Auth and database access will be added later. |
| `apps/scryfall-importer` | Scheduled Container-backed importer. Its protected trigger endpoint is ready; Scryfall download and database writes come next. |
| `packages/db` | Shared PostgreSQL schema and Drizzle migration tooling. |
| `packages/scryfall` | Runtime-neutral Scryfall API client, intended for eventual open-source publication. |

## Local development

```sh
pnpm install
pnpm dev:api
pnpm dev:importer
```

## Validation

```sh
pnpm typecheck
pnpm build
```

## Database migrations

`packages/db` owns the one shared PostgreSQL migration history. Set `DATABASE_URL` only when you are ready to connect a development or production database:

```sh
pnpm db:generate
DATABASE_URL='postgresql://…' pnpm db:migrate
```

## Deploy

Deploy both Workers after authenticating the Cloudflare CLI:

```sh
pnpm deploy
```

The root deploy command deliberately does not run migrations. During this initial phase, apply reviewed migrations manually before deployment. CI can later run the same ordered steps with protected credentials.

### Importer trigger secret

The importer Worker exposes `POST /imports`. It requires an `Authorization: Bearer <IMPORT_TRIGGER_SECRET>` header and starts the private Hono API in the importer Container. The Container is never directly public; the Worker validates the secret before forwarding a manual request.

For local development, copy `apps/scryfall-importer/.dev.vars.example` to `.dev.vars` in that directory and set the deployed Worker URL and production secret. Trigger an import without `curl` with:

```sh
pnpm import:scryfall
```

Before deploying the Container configuration, add the production secret with `cf workers secrets update` for the `yuriko-scryfall-importer` Worker.
