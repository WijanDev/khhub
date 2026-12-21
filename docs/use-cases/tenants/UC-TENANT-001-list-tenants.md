# UC-TENANT-001 — List tenants

- **Status:** partial
- **Area:** tenants
- **Tickets:** KH-102, KH-001, KH-026
- **Feature docs:** [docs/features/tenants/list-tenants.md](../../features/tenants/list-tenants.md)

## Actor and goal

An administrator sees every tenant in the control plane.

## Preconditions

- Actor is signed in as admin (required after KH-001)

## Main flow

1. Admin opens `/app/tenants`
2. App loads tenants
3. UI shows name, slug, status, and created date

## Failure flows

- Anonymous caller → unauthorized on the Start server function
- Load failure → error state

## Authorization

- Anonymous: deny
- Non-admin: deny
- Admin: allow

## Acceptance tests

- [x] Anonymous list is rejected on the Start server function — `tests/functions/server-functions-users-tenants.test.ts`

## Code references

- [`src/features/tenants/presentation/pages/tenants.tsx`](../../../src/features/tenants/presentation/pages/tenants.tsx)
- [`src/functions/tenants.ts`](../../../src/functions/tenants.ts)

## Test references

- [`tests/functions/server-functions-users-tenants.test.ts`](../../../tests/functions/server-functions-users-tenants.test.ts)

Status note: the current path is the Start tenants page and admin server function. The old `apps/` paths are gone.
