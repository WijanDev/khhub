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

- Anonymous caller → unauthorized on the root Start server function; Hono `/tenants` is still open
- Load failure → error state

## Authorization

- Anonymous: deny
- Non-admin: deny
- Admin: allow

## Acceptance tests

- [x] Tenants page renders — `apps/web/tests/routes/app/tenants.test.tsx`
- [x] Anonymous list is rejected on the root Start server function — `tests/functions/server-functions-users-tenants.test.ts`

## Code references

- [`apps/web/src/features/tenants/presentation/pages/tenants.tsx`](../../../apps/web/src/features/tenants/presentation/pages/tenants.tsx)
- [`apps/api/src/features/tenants/presentation/router.ts`](../../../apps/api/src/features/tenants/presentation/router.ts)

## Test references

- [`apps/web/tests/routes/app/tenants.test.tsx`](../../../apps/web/tests/routes/app/tenants.test.tsx)
