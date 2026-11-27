FROM oven/bun:1.3.6-debian AS base
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

FROM base AS generator
COPY package.json bun.lock ./
COPY prisma ./prisma
RUN bun install --frozen-lockfile && bun run db:generate

FROM base AS runner
ENV NODE_ENV=production TRANSFORMERS_CACHE=/tmp/transformers-cache
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates \
    && rm -rf /var/lib/apt/lists/*
COPY package.json bun.lock ./
RUN bun install --production --frozen-lockfile
COPY --from=generator /app/lib/prisma-client ./lib/prisma-client
COPY lib/db.ts ./lib/db.ts
COPY src ./src
USER bun
EXPOSE 4000
CMD ["bun", "run", "src/main.ts"]
