# Backend stack

Package: [`apps/api`](../../apps/api) (`@khhub/api`). The root Start app also serves users, tenants, connections, and cache purge as authenticated `createServerFn` handlers in [`src/functions`](../../src/functions), and storage as authenticated server routes under [`src/routes/api/storage`](../../src/routes/api/storage).

## Frameworks and libraries

| Concern | Tool | Declared version |
| --- | --- | --- |
| HTTP | Hono | `^4.11.3` |
| Runtime | Cloudflare Workers (`wrangler dev` / Workers) | Wrangler `^4.54.0` |
| Validation | `@hono/zod-validator` + Zod 4 | `^0.7.6` / `^4.3.4` |
| Auth | Better Auth + Drizzle adapter + admin plugin | `^1.4.10` |
| ORM | Drizzle ORM | `^0.45.1` |
| SQL | Cloudflare D1 (SQLite) | binding `DB` |
| Cache | Cloudflare KV | binding `CACHE` |
| Files | Cloudflare R2 | binding `STORAGE` |
| Email | `resend`, `mailgun.js`, Unosend HTTP | |
| Shared contracts | `@khhub/shared` re-export of `src/shared` | workspace |

Manifest: [`apps/api/package.json`](../../apps/api/package.json). Worker config: [`apps/api/wrangler.json`](../../apps/api/wrangler.json). Compatibility date `2024-12-30`, flag `nodejs_compat`.

## How the Worker is mounted

Entry: [`apps/api/src/index.ts`](../../apps/api/src/index.ts).

```
app
  logger
  CORS (credentials, allowlisted origins)
  /
    GET  /health
    GET  /hello
    *    /auth/*      Better Auth
    *    /tenants/*   tenants router
    *    /users/*     users router
    *    /storage/*   storage router
    *    /cache/*     cache router
  404 / onError JSON handlers
```

There is **no `/api` prefix**. Production is expected to use the `api.khhub.app` subdomain. `export type ApiType = typeof apiRoutes` is what the web Hono client consumes.

## Path aliases

Defined in [`apps/api/tsconfig.json`](../../apps/api/tsconfig.json) and Vitest:

| Alias | Target |
| --- | --- |
| `@/*` | `src/*` |
| `@shared/*` | `src/shared/*` |
| `@auth/*` | `src/features/auth/*` |
| `@users/*` | `src/features/users/*` |
| `@tenants/*` | `src/features/tenants/*` |
| `@storage/*` | `src/features/storage/*` |
| `@email/*` | `src/features/email/*` |
| `@cache/*` | `src/features/cache/*` |
| `@server/*` | root `src/server/*` |
| `@tests/*` | `tests/*` |

Tenants router still imports with `@/features/tenants/...`; other features use the feature aliases.

## Environment bindings

Typed in [`src/server/env.ts`](../../src/server/env.ts). The API re-exports that type from [`apps/api/src/shared/domain/types.ts`](../../apps/api/src/shared/domain/types.ts):

- Bindings: `DB`, `CACHE`, `STORAGE`
- Vars/secrets: `ENVIRONMENT`, `AUTH_SECRET`, `EMAIL_PROVIDER`, provider keys, `WEB_APP_URL`

Local secrets live in `apps/api/.dev.vars` (gitignored). Example: [`apps/api/.dev.vars.example`](../../apps/api/.dev.vars.example). Setup notes: [`apps/api/README.md`](../../apps/api/README.md).

## Request handling pattern

Most business features follow:

1. Hono router (`presentation/router.ts`)
2. Hono `getUseCases(c)` wrapper that calls a root factory such as `getUsersUseCases(env)`
3. Use case class under `src/server/<feature>/application/use-cases/*.use-case.ts`
4. Repository interface + Drizzle implementation (users, tenants)
5. Direct adapters for storage (R2) and cache (KV)

Auth is a thin passthrough: [`src/features/auth/presentation/router.ts`](../../apps/api/src/features/auth/presentation/router.ts) forwards `c.req.raw` to Better Auth.

Validation middleware: [`src/shared/infrastructure/http/middleware/validation.ts`](../../apps/api/src/shared/infrastructure/http/middleware/validation.ts). Failures return `400` with `{ error: "Validation failed", details }`.

Auth middleware exists in [`src/shared/infrastructure/http/middleware/auth.ts`](../../apps/api/src/shared/infrastructure/http/middleware/auth.ts) (`authMiddleware`, `requireAuth`, `requireAdmin`) but **is not attached to any production route**. See [../architecture/auth.md](../architecture/auth.md).

## Scripts

| Script | Command |
| --- | --- |
| `dev` | `wrangler dev` (default port 8787) |
| `build` | no-op echo |
| `start` | `node dist/index.js` — `dist/` is not produced |
| `db:generate` | `drizzle-kit generate` |
| `db:migrate` | `wrangler d1 migrations apply khhub-db --local` |
| `db:migrate:prod` | same, `--remote` |
| `db:studio` / `db:push` | Drizzle Kit |
| `test` | Vitest (Node environment) |
| `lint` | `eslint src/` — ESLint is not set up |

## Tests

[`apps/api/vitest.config.ts`](../../apps/api/vitest.config.ts) runs `tests/**/*.test.ts` in Node with setup mocks for D1/KV. Coverage include is `src/**`. Existing `coverage/` output is stale relative to the current folder layout.
