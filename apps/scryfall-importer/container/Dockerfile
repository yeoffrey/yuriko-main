FROM oven/bun:1

WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production

COPY server.ts ./server.ts
EXPOSE 8080

CMD ["bun", "run", "server.ts"]
