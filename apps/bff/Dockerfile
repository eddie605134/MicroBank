# Build context is the monorepo root (see docker-compose.yml)
FROM node:24-alpine AS build
RUN corepack enable
WORKDIR /repo
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY packages/shared/package.json packages/shared/
COPY apps/bff/package.json apps/bff/
RUN pnpm install --filter @microbank/shared --filter @microbank/bff --frozen-lockfile
COPY packages/shared packages/shared
COPY apps/bff apps/bff
RUN pnpm --filter @microbank/shared build && pnpm --filter @microbank/bff build

FROM node:24-alpine
WORKDIR /repo
ENV NODE_ENV=production
COPY --from=build /repo /repo
EXPOSE 3001
CMD ["node", "apps/bff/dist/server.js"]
