# List users

**Status:** implemented (API + web list); Hono API is unauthenticated; root Start list uses an admin server function  
**Group:** users  
**Use case:** [UC-USER-001](../../use-cases/users/UC-USER-001-list-users.md)

## Purpose

Show every user account to an administrator.

## Code

| Layer | Path |
| --- | --- |
| Web page | [`apps/web/src/features/users/presentation/pages/users.tsx`](../../../apps/web/src/features/users/presentation/pages/users.tsx) and root [`src/features/users/presentation/pages/users.tsx`](../../../src/features/users/presentation/pages/users.tsx) |
| Web routing | [`apps/web/src/features/users/presentation/routing.tsx`](../../../apps/web/src/features/users/presentation/routing.tsx); root [`src/routes/app.users.tsx`](../../../src/routes/app.users.tsx) |
| Query hooks | [`apps/web/src/shared/infrastructure/lib/queries/users.ts`](../../../apps/web/src/shared/infrastructure/lib/queries/users.ts); root [`src/shared/infrastructure/lib/queries/users.ts`](../../../src/shared/infrastructure/lib/queries/users.ts) |
| Start server function | [`src/functions/users.ts`](../../../src/functions/users.ts) `listUsers` |
| API route | [`apps/api/src/features/users/presentation/router.ts`](../../../apps/api/src/features/users/presentation/router.ts) `GET /users` |
| Use case | [`src/server/users/application/use-cases/get-all-users.use-case.ts`](../../../src/server/users/application/use-cases/get-all-users.use-case.ts) |
| Repository | [`src/server/users/infrastructure/persistence/user.repository.ts`](../../../src/server/users/infrastructure/persistence/user.repository.ts) |
| Cache key | `users:all` in [`kv-cache.ts`](../../../src/server/cache/infrastructure/kv-cache.ts) |
| Tests | [`apps/api/tests/features/users/presentation/router.test.ts`](../../../apps/api/tests/features/users/presentation/router.test.ts), [`apps/web/tests/routes/app/users.test.tsx`](../../../apps/web/tests/routes/app/users.test.tsx) |

## Behavior

- `apps/web` route `/app/users/` prefetches the list, then `useUsersSuspense`. The root Start app serves `/app/users` with no trailing slash and the same prefetch loader.
- API returns `{ users: User[] }` with Better Auth fields (`image`, `role`, `banned`, `emailVerified`)
- List is cached in KV for 15 minutes
- UI shows avatar/initial, email verification, role, banned/active
- Refresh invalidates the query; `apps/web` purge calls `POST /cache/purge`; the root users page calls the `purgeCache` server function
- Root list requires an admin session. Anonymous, banned, and non-admin callers fail

## Gaps

- No Hono API auth or admin check
- Invite button has no handler
- No pagination, search, or filters (`PaginationParamsSchema` is unused)
- Shared `UserSchema` matches the Better Auth `image`, `role`, and `banned` fields; date fields are still strings
