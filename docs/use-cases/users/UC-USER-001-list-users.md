# UC-USER-001 — List users

- **Status:** partial
- **Area:** users
- **Tickets:** KH-102, KH-001, KH-026
- **Feature docs:** [docs/features/users/list-users.md](../../features/users/list-users.md)

## Actor and goal

An administrator sees every user account.

## Preconditions

- Actor is signed in
- Actor has admin role (required after KH-001)

## Main flow

1. Admin opens `/app/users`
2. App loads the user list
3. UI shows name, email, verification, role, and ban state

## Failure flows

- Anonymous or non-admin caller → unauthorized on the Start server function
- Load failure → error state

## Authorization

- Anonymous: deny
- Signed-in non-admin: deny
- Admin: allow

## Acceptance tests

- [x] Anonymous list is rejected on the Start server function — `tests/functions/server-functions-users-tenants.test.ts`

## Code references

- [`src/features/users/presentation/pages/users.tsx`](../../../src/features/users/presentation/pages/users.tsx)
- [`src/functions/users.ts`](../../../src/functions/users.ts)

## Test references

- [`tests/functions/server-functions-users-tenants.test.ts`](../../../tests/functions/server-functions-users-tenants.test.ts)

Status note: the current path is the Start users page and admin server function. The old `apps/` paths are gone.
