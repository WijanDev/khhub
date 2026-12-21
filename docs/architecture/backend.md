# Backend architecture

## Entry and composition

[`apps/api/src/index.ts`](../../apps/api/src/index.ts) builds one Hono app, applies logger + CORS, and mounts feature routers at `/`. There is no dependency-injection container.

The domain now lives under root [`src/server`](../../src/server). Use-case factories take `Env` instead of Hono `Context`:

- [`getUsersUseCases(env)`](../../src/server/users/users-use-cases.ts)
- [`getTenantsUseCases(env)`](../../src/server/tenants/tenants-use-cases.ts)
- [`getStorageUseCases(env)`](../../src/server/storage/storage-use-cases.ts)
- [`getCacheUseCases(env)`](../../src/server/cache/cache-use-cases.ts)

Each factory:

1. Reads `env.DB`, `env.CACHE`, `env.STORAGE` as needed
2. Creates Drizzle (`createDb`) and `CacheManager`
3. Instantiates repositories and use cases
4. For user deletion, also creates the email service from env

Hono routers in `apps/api` still call local `getUseCases(c)` wrappers that pass `c.env` into those root factories. Root Start server functions in [`src/functions`](../../src/functions) call the same factories after an admin session check. Auth does not use use cases. [`getAuth`](../../src/server/auth/better-auth.ts) already takes `{ env, req.url }`.

`apps/api` domain files remain thin re-exports of `src/server` until workspaces are deleted.

## Feature module shape

Canonical users/tenants layout after the port:

```
src/server/<name>/
  application/use-cases/*.use-case.ts
  <name>-use-cases.ts                         factory
  domain/repositories/*.repository.ts
  infrastructure/persistence/*.repository.ts

apps/api/src/features/<name>/
  presentation/router.ts                      Hono, stays until cutover
  ...                                         re-export shims
```

| Feature | Layers present | Persistence |
| --- | --- | --- |
| users | presentation, application, domain, infrastructure | Drizzle `DrizzleUserRepository` |
| tenants | same | Drizzle `DrizzleTenantRepository` |
| storage | presentation, application, infrastructure | R2 adapter, no repository |
| cache | presentation, application, infrastructure | KV adapter |
| email | domain, application, infrastructure | External HTTP/SDK |
| auth | presentation, infrastructure | Better Auth + Drizzle |

## Users

Router: [`users/presentation/router.ts`](../../apps/api/src/features/users/presentation/router.ts).  
Repository: [`user.repository.ts`](../../src/server/users/infrastructure/persistence/user.repository.ts).

Use cases cover list, get-with-tenants, update, delete (plus deletion email), membership add/update/remove, and users cache purge. Users are created only through Better Auth signup; there is no `POST /users`.

Reads go through KV. Writes invalidate `users:all` and `user:{id}`.

## Tenants

Router: [`tenants/presentation/router.ts`](../../apps/api/src/features/tenants/presentation/router.ts).  
Live repository: [`tenant.repository.ts`](../../src/server/tenants/infrastructure/persistence/tenant.repository.ts).

Use cases cover tenant CRUD and connection CRUD. `GET /tenants/:id` eager-loads connections. `findBySlug` exists on the repository and is unused.

A second persistence class, [`tenant-repo.ts`](../../src/server/tenants/infrastructure/persistence/tenant-repo.ts) (`TenantDbManager`), talks to D1 with raw SQL and is only exercised by tests. It is the unfinished “connect to the tenant’s own database” design.

## Storage

Hono router: [`storage/presentation/router.ts`](../../apps/api/src/features/storage/presentation/router.ts).  
Root Start routes live under [`src/routes/api/storage`](../../src/routes/api/storage) and call [`getStorageUseCases(env)`](../../src/server/storage/storage-use-cases.ts).  
Use cases talk to [`r2-storage.ts`](../../src/server/storage/infrastructure/r2-storage.ts). Hono download/info/delete still resolve a raw object key from the URL path, including leftover `/api/storage` prefixes in `pathHandler`. Start download, info, and delete reject keys outside `tenants/{tenantId}/files/` for the tenant in the path. Mutating Start storage routes use `createCsrfMiddleware()`.

## Email

No router. Templates render HTML. The factory picks Resend, Mailgun, or Unosend from `EMAIL_PROVIDER`. Auth and user deletion are the only production callers. Source: [`src/server/email`](../../src/server/email).

## Cache

KV is both an application cache and an admin purge API. List endpoints cache entire collections (`users:all`, `tenants:all`). Connection lists are cached for an hour, including connection strings.

## Shared kernel

[`src/server/env.ts`](../../src/server/env.ts) holds `Env` and `AuthSession`.  
[`src/server/db`](../../src/server/db) holds the Drizzle schema and `createDb`.

[`apps/api/src/shared`](../../apps/api/src/shared) still holds:

- `domain/types.ts` — re-exports `Env` / `AuthSession` and keeps Hono `Variables`
- `infrastructure/db` — re-export shim for the root schema
- `infrastructure/http/middleware` — Zod validation helpers and unused auth middleware

Hono context variables `userId`, `tenantId`, and `session` are declared. `tenantId` is never set. CORS allows `X-Tenant-ID`; no handler reads it.

## Error handling

Routers catch use-case errors and return generic 500 JSON. The app-level `onError` also returns `{ error: "Internal Server Error" }`. Validation failures are 400 with field details. Missing entities are 404. There is no domain error type or Result/Either pattern.

## Testing architecture

Root port tests sit under `tests/server`. API tests sit under `apps/api/tests` and mock D1. They exercise routers and adapters more than use cases. Because auth middleware is not mounted, tests encode the current open-API behavior.
