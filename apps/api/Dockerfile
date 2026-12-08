FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@latest --activate
WORKDIR /app

# Install dependencies
FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/api/package.json apps/api/
COPY packages/shared/package.json packages/shared/
RUN pnpm install --frozen-lockfile

# Build shared
FROM deps AS build-shared
COPY packages/shared/ packages/shared/
RUN pnpm --filter @boundless-hub/shared build

# Build API
FROM build-shared AS build
COPY apps/api/ apps/api/
RUN pnpm --filter @boundless-hub/api exec prisma generate
RUN pnpm --filter @boundless-hub/api build

# Production
FROM node:22-alpine AS runner
WORKDIR /app
COPY --from=build /app/apps/api/dist ./dist
COPY --from=build /app/apps/api/prisma ./prisma
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/api/node_modules ./apps/api/node_modules

ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "dist/main.js"]
