# Deploying the API

Decision record: [ADR-0012](../adr/0012-deployable-api-build.md). The host is not chosen yet (F-04, issue #125); everything here works on any host that runs a Node process or a container.

## Build

Without Docker (Node >= 24, pnpm 9.15.9):

```sh
pnpm install --frozen-lockfile     # also runs `prisma generate`
pnpm build:api                     # SWC -> apps/api/dist (plain ESM, decorator metadata kept)
NODE_ENV=production DATABASE_URL=... pnpm start:api
```

With Docker, from the repo root:

```sh
docker build -t fahr24-api .                       # runtime image
docker build --target migrate -t fahr24-api-migrate .   # migration image
```

The runtime image runs as the non-root `node` user, contains production dependencies and `dist` only, and bakes in no secrets.

## Run

```sh
docker run --rm -p 3000:3000 \
  -e DATABASE_URL=... -e AUTH_JWT_SECRET=... -e GOOGLE_MAPS_API_KEY=... fahr24-api
```

Every variable is documented in `.env.example`. `NODE_ENV=production` is set by the image. The demo provider must stay off: the process refuses to boot with `FAHR24_ENABLE_DEMO_PROVIDER=true` in production. `PORT` defaults to 3000; leave `HOST` unset in a container so it binds all interfaces.

## Migrate

Run migrations as a separate step before (or during) a rollout, never at container start:

```sh
docker run --rm -e DATABASE_URL=... fahr24-api-migrate     # prisma migrate deploy
# or, from a checkout:
pnpm --filter @fahr24/api db:deploy
```

## Health and readiness

| Route               | Use                | Behavior                                                                   |
| ------------------- | ------------------ | -------------------------------------------------------------------------- |
| `GET /health`       | liveness           | 200 `{status, uptimeSeconds}`, no database access                          |
| `GET /health/ready` | readiness, routing | 200 `{status: "ready"}` after `SELECT 1`; else 503 with the error envelope |

Readiness error codes: `DATABASE_UNAVAILABLE` (query failed or exceeded 2 seconds), `DATABASE_NOT_CONFIGURED` (no `DATABASE_URL`). Responses carry no driver detail. Point the host's health probe at `/health` and its traffic gate at `/health/ready`.

## Still open for F-04

- Which host and region; how the container or process is started and restarted.
- TLS and reverse proxy; then `trust proxy` (client IPs for the rate limits) and HSTS.
- Domain and the public API base URL for the mobile app.
- Secret injection (`DATABASE_URL`, `AUTH_JWT_SECRET`, `GOOGLE_MAPS_API_KEY`) and database backups.
- Database pool limits: a readiness query that times out keeps its pg pool connection, so a black-holed database can fill the pool. Consider the pool `connectionTimeoutMillis` and a `statement_timeout` once the host is chosen.
- Log shipping. Logs are redacted by the API; no coordinates, addresses or emails.
