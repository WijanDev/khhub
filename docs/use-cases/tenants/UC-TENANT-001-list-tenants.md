# UC-TENANT-001 — List tenants

- **Status:** partial
- **Area:** tenants
- **Tickets:** KH-37, KH-15, KH-10
- **Feature docs:** [docs/features/tenants/list-tenants.md](../../features/tenants/list-tenants.md)

## Actor and goal

An administrator sees every congregation in the control plane.

## Preconditions

- Actor is signed in as admin

## Main flow

1. Admin opens `/app/tenants`
2. App loads tenants
3. UI shows name, slug, status, and created date

## Failure flows

- Anonymous visitor opens `/app/tenants` → redirect to `/auth/signin`
- Signed-in non-admin opens `/app/tenants` → usable access-denied page in the app shell. It says they do not have permission to view this page and should request permissions from an administrator. The list server function still rejects the caller
- Other load failure → usable route error page in the app shell

## Authorization

- Anonymous: deny
- Non-admin: deny
- Admin: allow

## Acceptance tests

- [x] Anonymous list is rejected on the Start server function — `tests/functions/server-functions-users-tenants.test.ts`
- [x] Private Start server functions reject callers without cookies — `tests/browser/kh-15-server-boundary.browser.test.ts`
- [x] Signed-in non-admin sees the access-denied page, not the router error overlay — `tests/routes/access-denied.test.tsx`

## Code references

- [`src/features/tenants/presentation/pages/tenants.tsx`](../../../src/features/tenants/presentation/pages/tenants.tsx)
- [`src/functions/tenants.ts`](../../../src/functions/tenants.ts)

## Test references

- [`tests/functions/server-functions-users-tenants.test.ts`](../../../tests/functions/server-functions-users-tenants.test.ts)
- [`tests/functions/kh-15-start-server-boundary.test.ts`](../../../tests/functions/kh-15-start-server-boundary.test.ts)
- [`tests/browser/kh-15-server-boundary.browser.test.ts`](../../../tests/browser/kh-15-server-boundary.browser.test.ts)
- [`tests/routes/access-denied.test.tsx`](../../../tests/routes/access-denied.test.tsx)

Status note: the current path is the Start tenants page and admin server function. The old `apps/` paths are gone.
