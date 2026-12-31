# Backend stack

The running server is the root TanStack Start Worker. Users, tenants, connections, cache purge, and invitations run as `createServerFn` handlers in [`src/functions`](../../src/functions). Storage runs as authenticated server routes under [`src/routes/api/storage`](../../src/routes/api/storage). Better Auth runs as a same-origin server route at [`src/routes/api/auth/$.ts`](../../src/routes/api/auth/$.ts). The previous Hono API tree is gone.

## Frameworks and libraries

| Concern | Tool | Declared version |
| --- | --- | --- |
| App server | TanStack Start `createServerFn` and server routes | `1.170.3` |
| Runtime | Cloudflare Workers | Wrangler `^4.177.0` |
| Validation | Zod 4 on server-function inputs and shared schemas | `4.6.7` |
| Auth | Better Auth + Drizzle adapter + admin plugin | `^1.7.32` |
| ORM | Drizzle ORM | `^0.45.4` |
| SQL | Cloudflare D1 (SQLite) | binding `DB` |
| Cache | Cloudflare KV | binding `CACHE` |
| Files | Cloudflare R2 | binding `STORAGE` |
| Email | Cloudflare Email Sending `EMAIL` binding | |
| Shared contracts | root [`src/shared`](../../src/shared) | |

Manifest: [`package.json`](../../package.json). Plugin 2 Worker config: [`cloudflare.config.ts`](../../cloudflare.config.ts). Wrangler D1 and local bindings: [`wrangler.jsonc`](../../wrangler.jsonc). Compatibility date `2024-12-30`, flag `nodejs_compat`. Entry: `@tanstack/react-start/server-entry`.

## How the Worker is mounted

```
TanStack Start Worker on port 3000
  file routes under src/routes
  GET/POST /api/auth/$     Better Auth
  server functions         hello, users, tenants, connections, cache purge, invitations
  /api/storage/*           authenticated storage server routes
```

There is no `/health` route. Hono is gone, so there is no CORS allowlist and no second-origin API client. The UI talks to the same origin.

## Path aliases

Defined in [`tsconfig.json`](../../tsconfig.json), [`vite.config.ts`](../../vite.config.ts), and [`tests/vitest.config.ts`](../../tests/vitest.config.ts):

| Alias | Target |
| --- | --- |
| `@/*` | `src/*` |
| `@shared/*` | `src/shared/*` |
| `@auth/*` | `src/features/auth/*` |
| `@users/*` | `src/features/users/*` |
| `@tenants/*` | `src/features/tenants/*` |
| `@app/*` | `src/features/app/*` |
| `@public/*` | `src/features/public/*` |
| `@settings/*` | `src/features/settings/*` |

## Environment bindings

Typed in [`src/server/env.ts`](../../src/server/env.ts):

- Bindings: `DB`, `CACHE`, `STORAGE`, `EMAIL`
- Vars/secrets: `ENVIRONMENT`, `AUTH_SECRET`, `WEB_APP_URL`, optional `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `APPLE_CLIENT_ID`, and `APPLE_CLIENT_SECRET`

Local secrets live in root `.dev.vars` (gitignored). Example: [`.dev.vars.example`](../../.dev.vars.example). Generate `AUTH_SECRET` with `openssl rand -base64 32` and keep it only in `.dev.vars`. Plugin 2 loads those values only for keys declared with `bindings.secret()` in [`cloudflare.config.ts`](../../cloudflare.config.ts). Wrangler lists `AUTH_SECRET` under `secrets.required`. `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `APPLE_CLIENT_ID`, and `APPLE_CLIENT_SECRET` are optional Worker secrets. A social provider stays off unless both of its secrets are set. `getStartAuth()` requires a strong `AUTH_SECRET`. Connection strings are encrypted with a key derived from that secret. R2 objects are reached only through the server `STORAGE` binding. `src/server` stays free of `cloudflare:workers`.

## Request handling pattern

Most business features follow:

1. File route or UI query helper
2. Server function in [`src/functions`](../../src/functions) with `adminMiddleware` or `invitationMiddleware`, or a storage server route with session middleware. Invitation preview and accept use a valid invitation token
3. Use case class under `src/server/<feature>/application/use-cases/*.use-case.ts`
4. Repository interface + Drizzle implementation (users, tenants)
5. Direct adapters for storage (R2) and cache (KV)

Auth is a thin passthrough: [`src/routes/api/auth/$.ts`](../../src/routes/api/auth/$.ts) forwards the request to Better Auth.

Server-function input validators use Zod. Failures throw before the handler runs.

Private server functions load the session themselves. UI `beforeLoad` is not the data boundary. See [../architecture/auth.md](../architecture/auth.md).

## Scripts

| Script | Command |
| --- | --- |
| `dev` | `vp dev --port 3000` |
| `build` | `vp build` |
| `preview` | `vp preview --port 3000` |
| `db:generate` | `drizzle-kit generate` |
| `db:migrate` | `wrangler d1 migrations apply khhub-start-db --local` |
| `db:studio` | Drizzle Kit. Needs `@libsql/client` after `npm i` |
| `test` | Root `vp test` against `tests/` |
| `typecheck` | `tsc --noEmit` |

## Tests

Root Vitest runs `tests/`. Server-domain tests live under [`tests/server`](../../tests/server). Function and storage-route tests live under [`tests/functions`](../../tests/functions) and [`tests/storage`](../../tests/storage).
