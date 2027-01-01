# Unify KH Hub on TanStack Start

Process for collapsing the former monorepo into **one TanStack Start app** at the repository root.

Tickets for this work are [KH-4](https://linear.app/kingdom-hall-hub/project/kh-020-unify-the-app-on-tanstack-start-3889be84577e) through [KH-14](https://linear.app/kingdom-hall-hub/issue/KH-14). Linear is the ticket store. This file keeps the decisions and phase history. The running tree is one Start app at the repo root. The old `apps/` and `packages/` trees are gone. Current-state docs describe that app. The child slices are done. The parent tracker remains [KH-4](https://linear.app/kingdom-hall-hub/project/kh-020-unify-the-app-on-tanstack-start-3889be84577e). [UC-PLAT-001](../docs/use-cases/platform/UC-PLAT-001-unify-tanstack-start.md) is implemented.

Each unification change followed [`AGENTS.md`](../AGENTS.md): update UC-PLAT-001, cover new behavior with tests, and keep `docs/` and this process record in sync.

## Decisions

| Decision | Choice |
| --- | --- |
| App shape | One package at the repo root, one `package.json`, one `src/` |
| UI framework | TanStack Start |
| Routing | File-based routing under `src/routes` |
| App data | `createServerFn` server functions |
| HTTP leftovers | Server routes only where a real HTTP contract is required |
| Auth | Better Auth, same origin |
| Hosting | Local Worker + D1 + KV + R2. Public hosting stays parked in KH-25 until the app is stable and secure |
| Remove | Hono, `@hono/zod-validator`, `hono/client`, `ApiType`, workspaces, Turborepo app split |

Hono is gone. Unification removed that second origin. The phase history below still records the old two-origin tree.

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

[KH-15](https://linear.app/kingdom-hall-hub/issue/KH-15), [KH-16](https://linear.app/kingdom-hall-hub/issue/KH-16), and [KH-17](https://linear.app/kingdom-hall-hub/issue/KH-17) keep their outcomes and land **during** KH-9–KH-11 on the new server boundary.

Use-case factories take `Env` ([`users-use-cases.ts`](../src/server/users/users-use-cases.ts)). Hono routers in `apps/api` still wrap those factories with `c.env` until cutover.

On the Worker, read env and bindings per request. Do not read secrets at module scope.

## Phases

Keep the old apps runnable until the new root app can sign in and load users/tenants. Then delete the old tree.

### 1. Scaffold the root Start app

Ticket: [KH-5](https://linear.app/kingdom-hall-hub/issue/KH-5)

- Root Vite + TanStack Start + local Worker plugin
- Enable file-based routing (today [`apps/web/vite.config.ts`](../apps/web/vite.config.ts) sets `routeFileIgnorePattern: '.+'`)
- Create empty `src/routes/__root.tsx`
- One Wrangler config targeting Workers, not Pages `dist/client`

Old `apps/web` and `apps/api` remain until phase 10.

### 2. Flatten shared schemas

Ticket: [KH-6](https://linear.app/kingdom-hall-hub/issue/KH-6)

- Move [`packages/shared`](../packages/shared) into `src/shared`
- Align user schemas with Better Auth while moving ([KH-21](https://linear.app/kingdom-hall-hub/issue/KH-21))
- Stop publishing `@khhub/shared` as a workspace package

### 3. Port the server domain off Hono

Ticket: [KH-7](https://linear.app/kingdom-hall-hub/issue/KH-7)

- Move Drizzle schema, migrations usage, use cases, repositories, email, KV, R2 into `src/server`
- Replace `getUseCases(c: Context)` with env/bindings
- Keep use-case classes; drop Hono routers later

### 4. File-based routing and layouts

Ticket: [KH-8](https://linear.app/kingdom-hall-hub/issue/KH-8)

- Recreate current URLs as files under `src/routes`
- Public, auth, and app layouts
- Session guards on `/app` remain UX; data protection is phase 6–7
- Mount `/app` index redirect, which exists today but is not in [`router.tsx`](../apps/web/src/router.tsx)

### 5. Same-origin Better Auth

Ticket: [KH-9](https://linear.app/kingdom-hall-hub/issue/KH-9)

- Server route for `auth.handler`
- Same-origin auth client
- Strong `AUTH_SECRET`, no production fallback ([KH-17](https://linear.app/kingdom-hall-hub/issue/KH-17))
- Admin bootstrap still required ([KH-18](https://linear.app/kingdom-hall-hub/issue/KH-18))

### 6. JSON APIs become authenticated server functions

Ticket: [KH-10](https://linear.app/kingdom-hall-hub/issue/KH-10)

- Users, tenants, connections, cache purge
- Auth middleware on every private function ([KH-15](https://linear.app/kingdom-hall-hub/issue/KH-15))
- Connection strings omitted or encrypted ([KH-16](https://linear.app/kingdom-hall-hub/issue/KH-16))

### 7. Storage stays HTTP, with auth

Ticket: [KH-11](https://linear.app/kingdom-hall-hub/issue/KH-11)

- Server routes for upload/download/avatars
- Session + ownership checks
- Sanitize filenames; do not accept arbitrary R2 keys from anonymous callers

### 8. Remove the Hono client

Ticket: [KH-12](https://linear.app/kingdom-hall-hub/issue/KH-12)

- Loaders and Query hooks call server functions
- Delete `api-client.ts`, `hono`, `@hono/zod-validator`, `@khhub/api` types

### 9. Unify local tooling

Ticket: [KH-13](https://linear.app/kingdom-hall-hub/issue/KH-13)

- One Vitest config, one local Wrangler config, root scripts
- Public hosting IDs and domains stay parked in [KH-25](https://linear.app/kingdom-hall-hub/issue/KH-25)
- CI no longer builds workspace packages first unless still needed
- Cache purge prefix bug can be fixed here or in KH-10 ([KH-26](https://linear.app/kingdom-hall-hub/issue/KH-26))

### 10. Delete the old tree

Also KH-13:

- Remove `apps/`, `packages/`, Turbo workspace scripts, Hono leftovers
- Local D1 state must be re-bound to the root Wrangler project

### 11. Rewrite docs

Ticket: [KH-14](https://linear.app/kingdom-hall-hub/issue/KH-14)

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

- Congregation product scope beyond “this is the TypeScript app” ([KH-19](https://linear.app/kingdom-hall-hub/issue/KH-19))
- Central D1 vs per-tenant databases ([KH-20](https://linear.app/kingdom-hall-hub/issue/KH-20))
- Invite-only onboarding ([KH-24](https://linear.app/kingdom-hall-hub/issue/KH-24))

Those stay independent of the Start unification.
