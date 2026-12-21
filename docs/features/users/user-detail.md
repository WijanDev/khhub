# User detail

**Status:** server function implemented; web UI missing  
**Group:** users

## Purpose

Load one user and the tenants they belong to.

## Code

| Layer | Path |
| --- | --- |
| Server function | [`src/functions/users.ts`](../../../src/functions/users.ts) `getUser` |
| Use case | [`src/server/users/application/use-cases/get-user-by-id.use-case.ts`](../../../src/server/users/application/use-cases/get-user-by-id.use-case.ts) |
| Repository | [`src/server/users/infrastructure/persistence/user.repository.ts`](../../../src/server/users/infrastructure/persistence/user.repository.ts) (`findByIdWithTenants`) |
| Query hooks | [`src/shared/infrastructure/lib/queries/users.ts`](../../../src/shared/infrastructure/lib/queries/users.ts) (`useUser`, `useUserSuspense` — unused by a page) |
| Cache key | `user:{id}` |
| Tests | [`tests/functions/server-functions-users-tenants.test.ts`](../../../tests/functions/server-functions-users-tenants.test.ts) |

## Behavior

- Returns `{ user }` or missing
- Joins `user_tenants` and tenant summary fields
- Cached for 5 minutes
- Requires an admin session

## Gaps

- No `/app/users/:id` page
