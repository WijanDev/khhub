# Backend architecture

## Entry and composition

The Start Worker serves file routes, server functions, and server routes. There is no dependency-injection container.

The domain lives under root [`src/server`](../../src/server). Use-case factories take `Env`:

- [`getUsersUseCases(env)`](../../src/server/users/users-use-cases.ts)
- [`getTenantsUseCases(env)`](../../src/server/tenants/tenants-use-cases.ts)
- [`getStorageUseCases(env)`](../../src/server/storage/storage-use-cases.ts)
- [`getCacheUseCases(env)`](../../src/server/cache/cache-use-cases.ts)

Each factory:

1. Reads `env.DB`, `env.CACHE`, `env.STORAGE` as needed
2. Creates Drizzle (`createDb`) and `CacheManager`
3. Instantiates repositories and use cases
4. For user deletion, also creates the email service from env

Root Start server functions in [`src/functions`](../../src/functions) call the same factories after an admin session check. Congregation admin operations use the congregation domain after an admin session check. Congregation activation and coordinator replacement use that domain after a signed-in session check. Invitation create uses the invitation domain after a signed-in admin or coordinator check. Invitation context uses the invitation domain after a signed-in, non-banned session check. Invitation preview and accept use the invitation domain after a valid invitation token. Publishers server functions use the publishers domain after a signed-in, non-banned session check. Storage server routes call `getStorageUseCases(env)` after session checks. Auth does not use use cases. [`getStartAuth`](../../src/server/auth/better-auth.ts) takes `{ env, req.url }` and requires a strong `AUTH_SECRET`.

## Feature module shape

Canonical users/tenants layout:

```
src/server/<name>/
  application/use-cases/*.use-case.ts
  <name>-use-cases.ts                         factory
  domain/repositories/*.repository.ts
  infrastructure/persistence/*.repository.ts

src/functions/<name>.ts                       authenticated server functions
src/routes/api/storage/                       authenticated storage server routes
```

| Feature | Layers present | Persistence |
| --- | --- | --- |
| users | application, domain, infrastructure | Drizzle `DrizzleUserRepository` |
| tenants | same | Drizzle `DrizzleTenantRepository` |
| storage | application, infrastructure | R2 adapter, no repository |
| cache | application, infrastructure | KV adapter |
| email | domain, application, infrastructure | Cloudflare Email Sending binding |
| auth | infrastructure | Better Auth + Drizzle |
| invitations | domain | D1 SQL for hashed invitation records |

## Users

Server functions: [`src/functions/users.ts`](../../src/functions/users.ts).  
Repository: [`user.repository.ts`](../../src/server/users/infrastructure/persistence/user.repository.ts).

Use cases cover list, get-with-tenants, update, delete (plus deletion email), membership add/update/remove, and users cache purge. Users are created through invitation acceptance or local admin bootstrap. Public Better Auth signup is disabled.

Reads go through KV. Writes invalidate `users:all` and `user:{id}`.

## Current tenant

Resolver: [`src/server/tenancy/current-tenant.ts`](../../src/server/tenancy/current-tenant.ts).  
Server function: [`src/functions/tenancy.ts`](../../src/functions/tenancy.ts) `getCurrentTenantFn`.

A signed-in member resolves their single congregation. A global admin with membership also resolves that congregation and keeps the admin flag. A global admin without membership still resolves as admin with no current tenant. Tenant file handlers use that context to reject callers who are not members of the named congregation.

## Tenant-scoped data

Layer: [`src/server/tenancy/tenant-data.ts`](../../src/server/tenancy/tenant-data.ts).

Congregation reads and writes on central D1 go through `createTenantScopedData`. Callers do not pass SQL. The layer builds `select`, `insert`, `update`, and `batchUpdate` statements and injects the scoped `tenant_id`. Publishers reads and writes use that layer. Congregation file keys are built as `tenants/{tenantId}/files/{filename}`. Control-plane tenant CRUD stays on the unscoped client.

## Tenants

Server functions: [`src/functions/tenants.ts`](../../src/functions/tenants.ts).  
Live repository: [`tenant.repository.ts`](../../src/server/tenants/infrastructure/persistence/tenant.repository.ts).

Use cases cover tenant CRUD and connection CRUD. Get-by-id eager-loads connections. `findBySlug` exists on the repository and is unused.

A second persistence class, [`tenant-repo.ts`](../../src/server/tenants/infrastructure/persistence/tenant-repo.ts) (`TenantDbManager`), talks to D1 with raw SQL and is only exercised by tests. It is leftover from an unfinished per-tenant database helper. Congregation records start in central D1. Opening a congregation database is a later hybrid step, not current behavior.

## Storage

Root Start routes live under [`src/routes/api/storage`](../../src/routes/api/storage) and call [`getStorageUseCases(env)`](../../src/server/storage/storage-use-cases.ts).  
Use cases talk to [`r2-storage.ts`](../../src/server/storage/infrastructure/r2-storage.ts). Start download, info, and delete reject keys outside `tenants/{tenantId}/files/` for the tenant in the path. Mutating Start storage routes use `createCsrfMiddleware()`.

## Email

No dedicated email HTTP routes. Templates render HTML. The factory uses Cloudflare Email Sending through the `EMAIL` binding. Auth, invitation send, and user deletion are the production callers. Source: [`src/server/email`](../../src/server/email).

## Cache

KV is both an application cache and an admin purge path. List endpoints cache entire collections (`users:all`, `tenants:all`). Connection lists are cached for an hour and omit `connectionString`.

## Shared kernel

[`src/server/env.ts`](../../src/server/env.ts) holds `Env` and `AuthSession`.  
[`src/server/db`](../../src/server/db) holds the Drizzle schema and `createDb`.  
[`src/shared`](../../src/shared) holds Zod schemas and inferred types.

`src/server` stays free of `cloudflare:workers`. Worker env is read from the Start request helpers in [`src/functions/worker-env.ts`](../../src/functions/worker-env.ts).

## Error handling

Admin server functions throw `Unauthorized` or `Forbidden` from the admin session check. Invitation create and context throw `Unauthorized` or `Forbidden` from the invitation session check. Invitation preview and accept throw when the token is not valid. Storage routes map those failures to 401 or 403 JSON. Missing entities are 404. There is no domain error type or Result/Either pattern.

A signed-in person who opens an admin page without permission still receives that server rejection. The Start router renders it as an access-denied page in the app shell: the person does not have permission to view the page and should request permissions from an administrator. The page keeps the usual header, typography, and navigation, including a way back home and to the dashboard. Anonymous visitors never reach that page; the app loader redirects them to sign-in before the admin server function runs.

## Testing architecture

Server tests sit under `tests/server` and mock D1/KV. Function tests sit under `tests/functions`. Storage-route tests sit under `tests/storage` and assert session, ban, membership, and avatar-ownership checks. Current-tenant tests sit under `tests/tenancy`.
