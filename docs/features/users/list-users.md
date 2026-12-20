# List users

**Status:** implemented (API + web list); API is unauthenticated  
**Group:** users  
**Use case:** [UC-USER-001](../../use-cases/users/UC-USER-001-list-users.md)

## Purpose

Show every user account to an administrator.

## Code

| Layer | Path |
| --- | --- |
| Web page | [`apps/web/src/features/users/presentation/pages/users.tsx`](../../../apps/web/src/features/users/presentation/pages/users.tsx) |
| Web routing | [`apps/web/src/features/users/presentation/routing.tsx`](../../../apps/web/src/features/users/presentation/routing.tsx) |
| Query hooks | [`apps/web/src/shared/infrastructure/lib/queries/users.ts`](../../../apps/web/src/shared/infrastructure/lib/queries/users.ts) |
| API route | [`apps/api/src/features/users/presentation/router.ts`](../../../apps/api/src/features/users/presentation/router.ts) `GET /users` |
| Use case | [`apps/api/src/features/users/application/use-cases/get-all-users.use-case.ts`](../../../apps/api/src/features/users/application/use-cases/get-all-users.use-case.ts) |
| Repository | [`apps/api/src/features/users/infrastructure/persistence/user.repository.ts`](../../../apps/api/src/features/users/infrastructure/persistence/user.repository.ts) |
| Cache key | `users:all` in [`kv-cache.ts`](../../../apps/api/src/features/cache/infrastructure/kv-cache.ts) |
| Tests | [`apps/api/tests/features/users/presentation/router.test.ts`](../../../apps/api/tests/features/users/presentation/router.test.ts), [`apps/web/tests/routes/app/users.test.tsx`](../../../apps/web/tests/routes/app/users.test.tsx) |

## Behavior

- Web route `/app/users/` prefetches the list, then `useUsersSuspense`
- API returns `{ users: User[] }` with Better Auth fields (`image`, `role`, `banned`, `emailVerified`)
- List is cached in KV for 15 minutes
- UI shows avatar/initial, email verification, role, banned/active
- Refresh invalidates the query; purge calls `POST /cache/purge`

## Gaps

- No API auth or admin check
- Invite button has no handler
- No pagination, search, or filters (`PaginationParamsSchema` is unused)
- Shared `UserSchema` matches the Better Auth `image`, `role`, and `banned` fields; date fields are still strings
