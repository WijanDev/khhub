# Update user

**Status:** API implemented; web UI missing  
**Group:** users

## Purpose

Change a user’s name, image URL, global role, or ban flag.

## Code

| Layer | Path |
| --- | --- |
| API route | [`apps/api/src/features/users/presentation/router.ts`](../../../apps/api/src/features/users/presentation/router.ts) `PUT /users/:id` |
| Local body schema | same file, `UpdateUserApiSchema` |
| Use case | [`apps/api/src/features/users/application/use-cases/update-user.use-case.ts`](../../../apps/api/src/features/users/application/use-cases/update-user.use-case.ts) |
| Repository | [`apps/api/src/features/users/infrastructure/persistence/user.repository.ts`](../../../apps/api/src/features/users/infrastructure/persistence/user.repository.ts) |
| Stale shared schema | [`packages/shared/src/types/user.ts`](../../../packages/shared/src/types/user.ts) (`UpdateUserSchema`) |
| Tests | [`apps/api/tests/features/users/presentation/router.test.ts`](../../../apps/api/tests/features/users/presentation/router.test.ts) |

## Behavior

- Validates id and JSON body
- Accepts optional `name`, `image`, `role` (`user`/`admin`), `banned`
- Invalidates user list and detail cache
- Returns `{ message, user }` or 404

## Gaps

- Anyone can promote themselves or others to admin
- Ban is stored but never enforced
- No web editor for these fields
- Settings profile form does not call this API
