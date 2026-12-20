# Unify KH Hub on TanStack Start

Process for collapsing the current monorepo into **one TanStack Start app** at the repository root.

This document is the source of truth for tickets [KH-020](./todo/KH-020-unify-tanstack-start.md) through [KH-030](./backlog/KH-030-rewrite-docs-unified-app.md). Do not execute the migration until those tickets are picked up. The current tree (`apps/api`, `apps/web`, `packages/shared`) stays until cutover.

Each unification ticket follows [`AGENTS.md`](../AGENTS.md): update [UC-PLAT-001](../docs/use-cases/platform/UC-PLAT-001-unify-tanstack-start.md), cover new behavior with tests, and keep `docs/` and this roadmap in sync.

## Decisions

| Decision | Choice |
| --- | --- |
| App shape | One package at the repo root, one `package.json`, one `src/` |
| UI framework | TanStack Start (already used by `apps/web`) |
| Routing | File-based routing under `src/routes` |
| App data | `createServerFn` server functions |
| HTTP leftovers | Server routes only where a real HTTP contract is required |
| Auth | Better Auth, same origin |
| Hosting | Local Worker + D1 + KV + R2. Public hosting stays parked in KH-014 until the app is stable and secure |
| Remove | Hono, `@hono/zod-validator`, `hono/client`, `ApiType`, workspaces, Turborepo app split |

Hono is not the web framework today. It is the separate API on `api.khhub.app` / `localhost:8787`. Unification removes that second origin.

## Target runtime

```mermaid
flowchart LR
  Browser --> StartApp["TanStack Start khhub.app"]
  StartApp --> ServerFns["createServerFn"]
  StartApp --> ServerRoutes["server routes"]
  ServerFns --> UseCases["use cases"]
  ServerRoutes --> BetterAuth["Better Auth handler"]
  ServerRoutes --> Files["R2 upload download"]
  UseCases --> D1
  UseCases --> KV
  UseCases --> R2
```

Same origin means:

- No CORS allowlist between web and API
- No `api.khhub.app` client URL logic
- Session cookies stay first-party
- SSR loaders no longer forward cookies to another host

## Target layout

```
src/
  routes/                 file-based UI routes and required server routes
  features/               pages, layouts, feature UI
  server/                 use cases, db, email, cache, storage, auth
  shared/                 UI kit, i18n, schemas absorbed from packages/shared
migrations/
tests/
docs/
roadmap/
vite.config.ts
wrangler.jsonc
package.json
```

Suggested mapping from the current tree:

| Current | Target |
| --- | --- |
| [`apps/web/src/features`](../apps/web/src/features) | `src/features` |
| [`apps/web/src/shared`](../apps/web/src/shared) | `src/shared` |
| [`apps/web/src/router.tsx`](../apps/web/src/router.tsx) | replaced by `src/routes` + generated route tree |
| [`apps/api/src/features`](../apps/api/src/features) | `src/server` |
| [`apps/api/src/shared`](../apps/api/src/shared) | `src/server` |
| [`packages/shared/src`](../packages/shared/src) | `src/shared` schemas/types |
| [`apps/api/migrations`](../apps/api/migrations) | `migrations/` |
| [`apps/api/wrangler.json`](../apps/api/wrangler.json) + [`apps/web/wrangler.json`](../apps/web/wrangler.json) | one `wrangler.jsonc` with D1, KV, R2 |

Keep `docs/` and `roadmap/` at the root.

## Server functions vs server routes

Start server functions are the default replacement for Hono JSON handlers used by the UI.

**Use `createServerFn` for:**

- Users: list, detail, update, delete, memberships, users cache purge
- Tenants: list, CRUD, connections
- Cache purge
- Any loader/mutation currently going through [`apps/web/src/shared/infrastructure/lib/api-client.ts`](../apps/web/src/shared/infrastructure/lib/api-client.ts)

Query hooks in [`queries/users.ts`](../apps/web/src/shared/infrastructure/lib/queries/users.ts) and [`queries/tenants.ts`](../apps/web/src/shared/infrastructure/lib/queries/tenants.ts) should call those functions. TanStack Query can stay as the client cache.

**Use server routes for:**

- Better Auth catch-all. Today [`apps/api/src/features/auth/presentation/router.ts`](../apps/api/src/features/auth/presentation/router.ts) forwards `auth.handler(request)`. Keep that Request/Response handler on a Start server route such as `/api/auth/$`.
- R2 multipart upload, binary download, avatar bytes. Today [`apps/api/src/features/storage/presentation/router.ts`](../apps/api/src/features/storage/presentation/router.ts).

Home `/hello` can become a server function or a tiny public server route. Prefer a server function if only the home loader needs it.

Better Auth client today points at the API origin with `basePath: '/auth'` ([`auth-client.ts`](../apps/web/src/shared/infrastructure/lib/auth-client.ts)). After cutover it uses same-origin `baseURL` and the new path (`/api/auth` unless a different path is chosen and kept consistent).

## Security rule

Start treats server functions as API endpoints. A route `beforeLoad` redirect is UX only.

Every private server function and server route must:

1. Load the Better Auth session from the request
2. Reject missing sessions
3. Reject banned users
4. Enforce admin (or later tenant role) where the operation is privileged

Attach Start server middleware to those functions. Do **not** spend a cycle mounting the unused Hono middleware in [`apps/api/src/shared/infrastructure/http/middleware/auth.ts`](../apps/api/src/shared/infrastructure/http/middleware/auth.ts).

[KH-001](./backlog/KH-001-enforce-api-auth.md), [KH-002](./backlog/KH-002-protect-secrets-and-storage.md), and [KH-003](./backlog/KH-003-production-auth-config.md) keep their outcomes and land **during** KH-025–KH-027 on the new server boundary.

Use-case factories currently take Hono `Context` ([`users-use-cases.ts`](../apps/api/src/features/users/application/use-cases/users-use-cases.ts)). After the port they take runtime bindings or a small server env object.

On the Worker, read env and bindings per request. Do not read secrets at module scope.

## Phases

Keep the old apps runnable until the new root app can sign in and load users/tenants. Then delete the old tree.

### 1. Scaffold the root Start app

Ticket: [KH-021](./in-progress/KH-021-scaffold-root-start-app.md)

- Root Vite + TanStack Start + local Worker plugin
- Enable file-based routing (today [`apps/web/vite.config.ts`](../apps/web/vite.config.ts) sets `routeFileIgnorePattern: '.+'`)
- Create empty `src/routes/__root.tsx`
- One Wrangler config targeting Workers, not Pages `dist/client`

Old `apps/web` and `apps/api` remain until phase 10.

### 2. Flatten shared schemas

Ticket: [KH-022](./backlog/KH-022-flatten-shared-schemas.md)

- Move [`packages/shared`](../packages/shared) into `src/shared`
- Align user schemas with Better Auth while moving ([KH-010](./backlog/KH-010-align-shared-user-schema.md))
- Stop publishing `@khhub/shared` as a workspace package

### 3. Port the server domain off Hono

Ticket: [KH-023](./backlog/KH-023-port-server-domain.md)

- Move Drizzle schema, migrations usage, use cases, repositories, email, KV, R2 into `src/server`
- Replace `getUseCases(c: Context)` with env/bindings
- Keep use-case classes; drop Hono routers later

### 4. File-based routing and layouts

Ticket: [KH-024](./backlog/KH-024-file-based-routing.md)

- Recreate current URLs as files under `src/routes`
- Public, auth, and app layouts
- Session guards on `/app` remain UX; data protection is phase 6–7
- Mount `/app` index redirect, which exists today but is not in [`router.tsx`](../apps/web/src/router.tsx)

### 5. Same-origin Better Auth

Ticket: [KH-025](./backlog/KH-025-same-origin-better-auth.md)

- Server route for `auth.handler`
- Same-origin auth client
- Strong `AUTH_SECRET`, no production fallback ([KH-003](./backlog/KH-003-production-auth-config.md))
- Admin bootstrap still required ([KH-004](./todo/KH-004-admin-bootstrap.md))

### 6. JSON APIs become authenticated server functions

Ticket: [KH-026](./backlog/KH-026-server-functions-users-tenants.md)

- Users, tenants, connections, cache purge
- Auth middleware on every private function ([KH-001](./backlog/KH-001-enforce-api-auth.md))
- Connection strings omitted or encrypted ([KH-002](./backlog/KH-002-protect-secrets-and-storage.md))

### 7. Storage stays HTTP, with auth

Ticket: [KH-027](./backlog/KH-027-storage-server-routes.md)

- Server routes for upload/download/avatars
- Session + ownership checks
- Sanitize filenames; do not accept arbitrary R2 keys from anonymous callers

### 8. Remove the Hono client

Ticket: [KH-028](./backlog/KH-028-remove-hono-client.md)

- Loaders and Query hooks call server functions
- Delete `api-client.ts`, `hono`, `@hono/zod-validator`, `@khhub/api` types

### 9. Unify local tooling

Ticket: [KH-029](./backlog/KH-029-unify-tooling-deploy.md)

- One Vitest config, one local Wrangler config, root scripts
- Public hosting IDs and domains stay parked in [KH-014](./backlog/KH-014-park-public-hosting.md)
- CI no longer builds workspace packages first unless still needed
- Cache purge prefix bug can be fixed here or in KH-026 ([KH-015](./backlog/KH-015-fix-cache-purge-and-ssr-cookies.md))

### 10. Delete the old tree

Also KH-029:

- Remove `apps/`, `packages/`, Turbo workspace scripts, Hono leftovers
- Local D1 state must be re-bound to the root Wrangler project

### 11. Rewrite docs

Ticket: [KH-030](./backlog/KH-030-rewrite-docs-unified-app.md)

- [`docs/docs.md`](../docs/docs.md), stack, architecture, and feature files
- README points at the unified Start app

## Cutover checks

- Sign up, verify email, sign in, sign out on the same origin
- `/app/users` and `/app/tenants` load through server functions
- Anonymous calls to private server functions fail
- Avatar/file download requires a session
- `npm run db:migrate` still applies D1 SQL
- No remaining `hono` imports
- `apps/` and `packages/` are gone

## What this process does not decide

- Congregation product scope beyond “this is the TypeScript app” ([KH-005](./blocked/KH-005-product-and-stack-direction.md))
- Central D1 vs per-tenant databases ([KH-006](./blocked/KH-006-tenancy-model.md))
- Invite-only onboarding ([KH-013](./backlog/KH-013-invite-only-onboarding.md))

Those stay independent of the Start unification.
