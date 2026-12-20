# User detail

**Status:** API implemented; web UI missing  
**Group:** users

## Purpose

Load one user and the tenants they belong to.

## Code

| Layer | Path |
| --- | --- |
| API route | [`apps/api/src/features/users/presentation/router.ts`](../../../apps/api/src/features/users/presentation/router.ts) `GET /users/:id` |
| Use case | [`apps/api/src/features/users/application/use-cases/get-user-by-id.use-case.ts`](../../../apps/api/src/features/users/application/use-cases/get-user-by-id.use-case.ts) |
| Repository | [`apps/api/src/features/users/infrastructure/persistence/user.repository.ts`](../../../apps/api/src/features/users/infrastructure/persistence/user.repository.ts) (`findByIdWithTenants`) |
| Query hooks | [`apps/web/src/shared/infrastructure/lib/queries/users.ts`](../../../apps/web/src/shared/infrastructure/lib/queries/users.ts) (`useUser`, `useUserSuspense` — unused by a page) |
| Cache key | `user:{id}` |

## Behavior

- Returns `{ user }` or 404
- Joins `user_tenants` and tenant summary fields
- Cached for 5 minutes
- Path param is not run through `IdParamSchema`

## Gaps

- No `/app/users/:id` page
- Unauthenticated
- `POST /users/cache/purge` is registered after this route; `GET /users/cache` would be treated as an id
