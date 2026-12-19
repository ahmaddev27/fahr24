# ADR-0012: Deployable API: SWC build to plain ESM, container image, readiness check

Status: Accepted
Date: 2026-12-19
Decision maker: the owner (task F24-409, issue #139)

## Context

`apps/api` runs only through `pnpm dev:api`, a Node module hook that compiles TypeScript on the fly (`apps/api/scripts/ts-loader.mjs`). Production needs a start path without that hook and without devDependencies, on any host that takes a Node process or a container (the host is decided in F-04, issue #125). Constraints: NestJS DI needs `emitDecoratorMetadata`; the workspace packages (`@fahr24/*`) point `main` at TypeScript source; ADR-0004 forbids new tooling before it is needed.

## Options considered

1. **esbuild or tsx bundle.** Does not emit decorator metadata, so Nest cannot inject constructor parameters. Rejected.
2. **`tsc` emit.** Emits metadata, but the sources use extensionless relative imports (`moduleResolution: Bundler`), which Node ESM cannot load. Fixing it means rewriting every import to `.js` or switching module resolution across five packages. Workspace packages would still need their own builds and `exports` changes. Rejected as the larger change.
3. **`@swc/cli`, `nest build`, or a bundler (webpack, rollup).** New dependencies for a job the existing `@swc/core` already does. Rejected.
4. **Small build script on `@swc/core` (chosen).** `apps/api/scripts/build.mjs` compiles `apps/api/src` and the four workspace packages' `src` with the same SWC options the dev loader and vitest use (legacy decorators, decorator metadata, es2022). `module.resolveFully` writes explicit `.js` extensions and `jsc.paths` rewrites `@fahr24/*` to relative paths into the compiled output. The result is plain ESM under `apps/api/dist`, mirroring the repo layout, started with `node dist/apps/api/src/main.js`.
5. **Keep the dev loader in production.** Needs `@swc/core` at runtime and compiles on every start. Rejected.

## Decision

- Option 4. No new dependency. `pnpm --filter @fahr24/api build` and `start`; root aliases `build:api` and `start:api`.
- Runtime needs only production dependencies of `@fahr24/api` plus `dist`. The Prisma client is generated at build (`prisma generate`, also the postinstall hook) and compiled into `dist` with the rest.
- A multi-stage `Dockerfile` at the repo root: `build` (full install, generate, compile), `prod-deps` (`pnpm install --prod --ignore-scripts`), `runtime` (non-root `node` user, `NODE_ENV=production`, `HEALTHCHECK` on `/health`). A `migrate` target carries the Prisma CLI and runs `prisma migrate deploy`; migrations are never run at container start.
- `GET /health` stays a cheap liveness check with no database access. `GET /health/ready` runs `SELECT 1` through the shared `PRISMA_CLIENT` with a 2 second timeout: 200 `{status: "ready"}`, or 503 with the standard error envelope and the stable codes `DATABASE_UNAVAILABLE` and `DATABASE_NOT_CONFIGURED`. No driver message, host or query reaches the response or the log: readiness logs only the error class name, and the Prisma client emits errors as events (never to stderr itself) that are logged as the target only.
- CI builds the image in a separate job and smoke-starts it; it never pushes an image.
- The demo-provider boot guard is unchanged: production refuses `FAHR24_ENABLE_DEMO_PROVIDER=true` (ADR-0005).

## Consequences

- Source maps are not emitted; stack traces point at compiled files. Add them if debugging in production needs it.
- The build relies on SWC's `resolveFully` and `paths` behavior. The CI image smoke test catches a regression in either.
- The runtime image carries the workspace package manifests but not their sources; they are compiled into `dist`.
- Host, TLS or proxy termination, `trust proxy`, domain and secret injection stay open until F-04. See `docs/deploy/api.md`.
