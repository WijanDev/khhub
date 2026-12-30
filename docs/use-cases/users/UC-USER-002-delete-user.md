# UC-USER-002 — Delete a user

- **Status:** partial
- **Area:** users
- **Tickets:** KH-37, KH-15, KH-10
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
- Anonymous caller → unauthorized on the Start server function
- Current coordinator → rejected until a successor is assigned in the same replace operation
- Email failure does not roll back deletion

## Authorization

- Anonymous: deny
- Non-admin: deny
- Admin: allow

## Acceptance tests

- [x] Delete mutation wiring on the users page
- [x] Anonymous delete is rejected on the Start server function — `tests/functions/server-functions-users-tenants.test.ts`
- [x] Private Start server functions reject callers without cookies — `tests/browser/kh-15-server-boundary.browser.test.ts`

## Code references

- [`src/server/users/application/use-cases/delete-user.use-case.ts`](../../../src/server/users/application/use-cases/delete-user.use-case.ts)
- [`src/functions/users.ts`](../../../src/functions/users.ts)

## Test references

- [`tests/functions/server-functions-users-tenants.test.ts`](../../../tests/functions/server-functions-users-tenants.test.ts)
