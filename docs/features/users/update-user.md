# Update user

**Status:** implemented; users page can ban and name another admin  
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
- Users page can ban, unban, and name another `admin`
- Settings profile form does not call this function
