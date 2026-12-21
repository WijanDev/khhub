# Update user

**Status:** API implemented; web UI missing; root Start update uses an admin server function  
**Group:** users

## Purpose

Change a user’s name, image URL, global role, or ban flag.

## Code

| Layer | Path |
| --- | --- |
| API route | [`apps/api/src/features/users/presentation/router.ts`](../../../apps/api/src/features/users/presentation/router.ts) `PUT /users/:id` |
| Body schema | [`src/shared/types/user.ts`](../../../src/shared/types/user.ts) (`UpdateUserSchema`) |
| Use case | [`src/server/users/application/use-cases/update-user.use-case.ts`](../../../src/server/users/application/use-cases/update-user.use-case.ts) |
| Repository | [`src/server/users/infrastructure/persistence/user.repository.ts`](../../../src/server/users/infrastructure/persistence/user.repository.ts) |
| Shared schema home | [`src/shared/types/user.ts`](../../../src/shared/types/user.ts) (`UpdateUserSchema`) |
| Tests | [`apps/api/tests/features/users/presentation/router.test.ts`](../../../apps/api/tests/features/users/presentation/router.test.ts) |

## Behavior

- Validates id and JSON body
- Accepts optional `name`, `image`, `role` (`user`/`admin`), `banned`
- Invalidates user list and detail cache
- Returns `{ message, user }` or 404

## Gaps

- Anyone can promote themselves or others to admin on Hono
- Ban is stored and enforced on root Start server functions and Start storage routes
- Root Start update requires admin
- No web editor for these fields
- Settings profile form does not call this API
