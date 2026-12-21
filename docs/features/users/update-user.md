# Update user

**Status:** server function implemented; web UI missing  
**Group:** users

## Purpose

Change a user’s name, image URL, global role, or ban flag.

## Code

| Layer | Path |
| --- | --- |
| Server function | [`src/functions/users.ts`](../../../src/functions/users.ts) `updateUser` |
| Body schema | [`src/shared/types/user.ts`](../../../src/shared/types/user.ts) (`UpdateUserSchema`) |
| Use case | [`src/server/users/application/use-cases/update-user.use-case.ts`](../../../src/server/users/application/use-cases/update-user.use-case.ts) |
| Repository | [`src/server/users/infrastructure/persistence/user.repository.ts`](../../../src/server/users/infrastructure/persistence/user.repository.ts) |
| Tests | [`tests/functions/server-functions-users-tenants.test.ts`](../../../tests/functions/server-functions-users-tenants.test.ts) |

## Behavior

- Validates id and body
- Accepts optional `name`, `image`, `role` (`user`/`admin`), `banned`
- Invalidates user list and detail cache
- Returns `{ message, user }` or missing
- Requires an admin session

## Gaps

- Ban is stored and enforced on Start server functions and storage routes
- No web editor for these fields
- Settings profile form does not call this function
