FROM oven/bun:1.3.6-debian AS base
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

FROM base AS generator
COPY package.json bun.lock ./
COPY prisma ./prisma
RUN bun install --frozen-lockfile && bun run db:generate

FROM base AS runner
ENV NODE_ENV=production
COPY package.json bun.lock ./
RUN bun install --production --frozen-lockfile
COPY --from=generator /app/src/lib/prisma-client ./src/lib/prisma-client
COPY lib ./lib
COPY src ./src
EXPOSE 3000
CMD ["bun", "run", "src/index.ts"]
