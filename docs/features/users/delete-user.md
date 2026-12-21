# Delete user

**Status:** implemented (API + users page); Hono API is unauthenticated; root Start delete uses an admin server function  
**Group:** users  
**Use case:** [UC-USER-002](../../use-cases/users/UC-USER-002-delete-user.md)

## Purpose

Remove a user account and notify them by email.

## Code

| Layer | Path |
| --- | --- |
| Web mutation | [`apps/web/src/shared/infrastructure/lib/queries/users.ts`](../../../apps/web/src/shared/infrastructure/lib/queries/users.ts) (`useDeleteUser`); root copy calls `deleteUser` |
| Start server function | [`src/functions/users.ts`](../../../src/functions/users.ts) `deleteUser` |
| Web page | [`apps/web/src/features/users/presentation/pages/users.tsx`](../../../apps/web/src/features/users/presentation/pages/users.tsx) |
| API route | [`apps/api/src/features/users/presentation/router.ts`](../../../apps/api/src/features/users/presentation/router.ts) `DELETE /users/:id` |
| Use case | [`src/server/users/application/use-cases/delete-user.use-case.ts`](../../../src/server/users/application/use-cases/delete-user.use-case.ts) |
| Email template | [`src/server/email/application/templates.ts`](../../../src/server/email/application/templates.ts) (`accountDeleted`) |
| Tests | API users router tests; web users page tests |

## Behavior

- Users page asks for confirmation (English `confirm()`), then deletes
- API deletes the D1 user (sessions/accounts cascade) and invalidates cache
- Deletion email failure is swallowed so the delete still succeeds
- Returns `{ message, user }` with id, email, name

## Gaps

- Unauthenticated Hono delete
- Confirm dialog is not translated
- Settings “Delete Account” does not call this API
- Path param is not Zod-validated
