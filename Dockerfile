# Fahr24 API image (ADR-0012). Build from the repo root:
#   docker build -t fahr24-api .
# Migrations are a separate command, see docs/deploy/api.md. No secrets are baked in:
# every setting arrives as an environment variable at run time (.env.example).
ARG NODE_IMAGE=node:24-bookworm-slim

# --- build: full install, prisma generate (postinstall), compile with SWC -------------
FROM ${NODE_IMAGE} AS build
ENV CI=true
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY packages/comparison-engine/package.json packages/comparison-engine/
COPY packages/contracts/package.json packages/contracts/
COPY packages/fare-calculator/package.json packages/fare-calculator/
COPY packages/provider-sdk/package.json packages/provider-sdk/
# The postinstall hook runs `prisma generate`, so the schema must be present before install.
# Prisma picks the import file extension of the generated client from tsconfig.json
# (without it the output imports ".ts" files, which Node cannot load).
COPY tsconfig.base.json ./
COPY apps/api/tsconfig.json apps/api/
COPY apps/api/prisma apps/api/prisma
COPY apps/api/prisma.config.ts apps/api/
RUN pnpm install --frozen-lockfile --filter "@fahr24/api..."
COPY apps/api apps/api
COPY packages packages
RUN pnpm --filter @fahr24/api build

# --- migrate: same toolchain, only used for `prisma migrate deploy` --------------------
FROM build AS migrate
# Calls the prisma CLI directly: corepack/pnpm would need network access at run time.
USER node
WORKDIR /app/apps/api
CMD ["node_modules/.bin/prisma", "migrate", "deploy"]

# --- prod-deps: production dependencies only, no lifecycle scripts --------------------
FROM ${NODE_IMAGE} AS prod-deps
ENV CI=true
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY packages/comparison-engine/package.json packages/comparison-engine/
COPY packages/contracts/package.json packages/contracts/
COPY packages/fare-calculator/package.json packages/fare-calculator/
COPY packages/provider-sdk/package.json packages/provider-sdk/
RUN pnpm install --frozen-lockfile --prod --ignore-scripts --filter "@fahr24/api..."

# --- runtime ---------------------------------------------------------------------------
FROM ${NODE_IMAGE} AS runtime
ENV NODE_ENV=production
ENV PORT=3000
WORKDIR /app
COPY --from=prod-deps --chown=node:node /app /app
COPY --from=build --chown=node:node /app/apps/api/dist /app/apps/api/dist
USER node
WORKDIR /app/apps/api
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "dist/apps/api/src/main.js"]
