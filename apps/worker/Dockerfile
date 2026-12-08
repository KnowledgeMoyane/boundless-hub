FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@latest --activate
WORKDIR /app

FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/worker/package.json apps/worker/
COPY packages/shared/package.json packages/shared/
RUN pnpm install --frozen-lockfile

FROM deps AS build
COPY packages/shared/ packages/shared/
COPY apps/worker/ apps/worker/
RUN pnpm --filter @boundless-hub/shared build
RUN pnpm --filter @boundless-hub/worker build

FROM node:22-alpine AS runner
WORKDIR /app
COPY --from=build /app/apps/worker/dist ./dist
COPY --from=build /app/node_modules ./node_modules

ENV NODE_ENV=production
CMD ["node", "dist/main.js"]
