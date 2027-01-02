# Delete user

**Status:** implemented; Start delete uses an admin server function  
**Group:** users  
**Use case:** [UC-USER-002](../../use-cases/users/UC-USER-002-delete-user.md)

## Purpose

Remove a user account and notify them by email.

## Code

| Layer                 | Path                                                                                                                                                                                                                     |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Query mutation        | [`src/shared/infrastructure/lib/queries/users.ts`](../../../src/shared/infrastructure/lib/queries/users.ts) (`useDeleteUser`)                                                                                            |
| Start server function | [`src/functions/users.ts`](../../../src/functions/users.ts) `deleteUser`                                                                                                                                                 |
| Page                  | [`src/features/users/presentation/pages/users.tsx`](../../../src/features/users/presentation/pages/users.tsx)                                                                                                            |
| Use case              | [`src/server/users/application/use-cases/delete-user.use-case.ts`](../../../src/server/users/application/use-cases/delete-user.use-case.ts)                                                                              |
| Email template        | [`src/server/email/application/templates.ts`](../../../src/server/email/application/templates.ts) (`accountDeleted`)                                                                                                     |
| Tests                 | [`tests/functions/server-functions-users-tenants.test.ts`](../../../tests/functions/server-functions-users-tenants.test.ts), [`tests/routes/leftover-ui-i18n.test.tsx`](../../../tests/routes/leftover-ui-i18n.test.tsx) |

## Behavior

- Users page asks for confirmation in the active UI language, then deletes
- The server function deletes the D1 user (sessions/accounts cascade) and invalidates cache
- Deleting the current coordinator is rejected until `replaceCoordinatorFn` assigns another elder of the same congregation in the same operation
- Deletion email failure is swallowed so the delete still succeeds
- Returns `{ message, user }` with id, email, name
- Anonymous, banned, and non-admin callers fail

## Gaps

- Settings “Delete Account” does not call this function
