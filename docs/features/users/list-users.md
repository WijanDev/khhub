# List users

**Status:** implemented; Start list uses an admin server function  
**Group:** users  
**Use case:** [UC-USER-001](../../use-cases/users/UC-USER-001-list-users.md)

## Purpose

Show every user account to an administrator.

## Code

| Layer | Path |
| --- | --- |
| Page | [`src/features/users/presentation/pages/users.tsx`](../../../src/features/users/presentation/pages/users.tsx) |
| Routing | [`src/routes/app.users.tsx`](../../../src/routes/app.users.tsx) |
| Query hooks | [`src/shared/infrastructure/lib/queries/users.ts`](../../../src/shared/infrastructure/lib/queries/users.ts) |
| Server function | [`src/functions/users.ts`](../../../src/functions/users.ts) `listUsers` |
| Use case | [`src/server/users/application/use-cases/get-all-users.use-case.ts`](../../../src/server/users/application/use-cases/get-all-users.use-case.ts) |
| Repository | [`src/server/users/infrastructure/persistence/user.repository.ts`](../../../src/server/users/infrastructure/persistence/user.repository.ts) |
| Cache key | `users:all` in [`kv-cache.ts`](../../../src/server/cache/infrastructure/kv-cache.ts) |
| Tests | [`tests/functions/server-functions-users-tenants.test.ts`](../../../tests/functions/server-functions-users-tenants.test.ts), [`tests/routes/access-denied.test.tsx`](../../../tests/routes/access-denied.test.tsx) |

## Behavior

- The Start app serves `/app/users` with a prefetch loader, then `useUsersSuspense`.
- The list server function returns `{ users: User[] }` with Better Auth fields (`image`, `role`, `banned`, `emailVerified`)
- List is cached in KV for 15 minutes
- UI shows avatar/initial, email verification, role, banned/active
- On a narrow viewport the users list stacks and wraps so Spanish, English, and Catalan labels stay fully visible
- The displayed global role uses `roles.*` labels. Spanish shows `admin` as «administrador». Stored `user.role` stays `user` or `admin`
- Refresh invalidates the query; the users page calls the `purgeCache` server function
- Admin can ban, unban, delete, and name another `admin` from this page
- The list requires an admin session. Anonymous callers are redirected to sign-in. A signed-in non-admin or banned caller still fails the server function and sees the access-denied page in the app shell

## Gaps

- Invite opens `/app/invitations`
- No pagination, search, or filters (`PaginationParamsSchema` is unused)
- Shared `UserSchema` matches the Better Auth `image`, `role`, and `banned` fields; date fields are still strings
