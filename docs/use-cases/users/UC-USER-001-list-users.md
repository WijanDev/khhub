# UC-USER-001 — List users

- **Status:** partial
- **Area:** users
- **Tickets:** KH-37, KH-15, KH-10
- **Feature docs:** [docs/features/users/list-users.md](../../features/users/list-users.md)

## Actor and goal

An administrator sees every user account.

## Preconditions

- Actor is signed in
- Actor has admin role

## Main flow

1. Admin opens `/app/users`
2. App loads the user list
3. UI shows name, email, verification, role, and ban state, with ban and name-admin actions

## Failure flows

- Anonymous visitor opens `/app/users` → redirect to `/auth/signin`
- Signed-in non-admin opens `/app/users` → usable access-denied page in the app shell. It says they do not have permission to view this page and should request permissions from an administrator. The list server function still rejects the caller
- Other load failure → usable route error page in the app shell

## Authorization

- Anonymous: deny
- Signed-in non-admin: deny
- Admin: allow

## Acceptance tests

- [x] Anonymous list is rejected on the Start server function — `tests/functions/server-functions-users-tenants.test.ts`
- [x] Private Start server functions reject callers without cookies — `tests/browser/kh-15-server-boundary.browser.test.ts`
- [x] Signed-in non-admin sees the access-denied page, not the router error overlay — `tests/routes/access-denied.test.tsx`

## Code references

- [`src/features/users/presentation/pages/users.tsx`](../../../src/features/users/presentation/pages/users.tsx)
- [`src/functions/users.ts`](../../../src/functions/users.ts)

## Test references

- [`tests/functions/server-functions-users-tenants.test.ts`](../../../tests/functions/server-functions-users-tenants.test.ts)
- [`tests/functions/kh-15-start-server-boundary.test.ts`](../../../tests/functions/kh-15-start-server-boundary.test.ts)
- [`tests/browser/kh-15-server-boundary.browser.test.ts`](../../../tests/browser/kh-15-server-boundary.browser.test.ts)
- [`tests/routes/access-denied.test.tsx`](../../../tests/routes/access-denied.test.tsx)

Status note: the current path is the Start users page and admin server function. The old `apps/` paths are gone.
