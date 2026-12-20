# Delete user

**Status:** implemented (API + users page); API is unauthenticated  
**Group:** users  
**Use case:** [UC-USER-002](../../use-cases/users/UC-USER-002-delete-user.md)

## Purpose

Remove a user account and notify them by email.

## Code

| Layer | Path |
| --- | --- |
| Web mutation | [`apps/web/src/shared/infrastructure/lib/queries/users.ts`](../../../apps/web/src/shared/infrastructure/lib/queries/users.ts) (`useDeleteUser`) |
| Web page | [`apps/web/src/features/users/presentation/pages/users.tsx`](../../../apps/web/src/features/users/presentation/pages/users.tsx) |
| API route | [`apps/api/src/features/users/presentation/router.ts`](../../../apps/api/src/features/users/presentation/router.ts) `DELETE /users/:id` |
| Use case | [`apps/api/src/features/users/application/use-cases/delete-user.use-case.ts`](../../../apps/api/src/features/users/application/use-cases/delete-user.use-case.ts) |
| Email template | [`apps/api/src/features/email/application/templates.ts`](../../../apps/api/src/features/email/application/templates.ts) (`accountDeleted`) |
| Tests | API users router tests; web users page tests |

## Behavior

- Users page asks for confirmation (English `confirm()`), then deletes
- API deletes the D1 user (sessions/accounts cascade) and invalidates cache
- Deletion email failure is swallowed so the delete still succeeds
- Returns `{ message, user }` with id, email, name

## Gaps

- Unauthenticated delete
- Confirm dialog is not translated
- Settings “Delete Account” does not call this API
- Path param is not Zod-validated
