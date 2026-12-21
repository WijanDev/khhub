# UC-USER-002 — Delete a user

- **Status:** partial
- **Area:** users
- **Tickets:** KH-102, KH-001, KH-026
- **Feature docs:** [docs/features/users/delete-user.md](../../features/users/delete-user.md)

## Actor and goal

An administrator deletes a user account and the user is notified by email.

## Preconditions

- Actor is an admin
- Target user exists

## Main flow

1. Admin confirms deletion on `/app/users`
2. Server deletes the user
3. Cache is invalidated
4. Deletion email is sent
5. List refreshes

## Failure flows

- Unknown user → not found
- Anonymous caller → unauthorized on the root Start server function; Hono delete is still open
- Email failure does not roll back deletion

## Authorization

- Anonymous: deny
- Non-admin: deny
- Admin: allow

## Acceptance tests

- [x] Delete mutation wiring on the users page tests
- [x] Anonymous delete is rejected on the root Start server function — `tests/functions/server-functions-users-tenants.test.ts`

## Code references

- [`src/server/users/application/use-cases/delete-user.use-case.ts`](../../../src/server/users/application/use-cases/delete-user.use-case.ts)

## Test references

- [`apps/web/tests/routes/app/users.test.tsx`](../../../apps/web/tests/routes/app/users.test.tsx)
- [`apps/api/tests/features/users/presentation/router.test.ts`](../../../apps/api/tests/features/users/presentation/router.test.ts)
