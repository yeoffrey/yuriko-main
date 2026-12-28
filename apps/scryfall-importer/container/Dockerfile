FROM oven/bun:1

WORKDIR /app
COPY apps/scryfall-importer/container/package.json apps/scryfall-importer/container/bun.lock ./
COPY packages/db /packages/db
RUN bun install --frozen-lockfile --production

COPY apps/scryfall-importer/container/server.ts ./server.ts
EXPOSE 8080

CMD ["bun", "run", "server.ts"]
