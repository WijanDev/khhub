# List tenants

**Status:** implemented; Start list uses an admin server function  
**Group:** tenants  
**Use case:** [UC-TENANT-001](../../use-cases/tenants/UC-TENANT-001-list-tenants.md)

## Purpose

Show every congregation in the control plane to the global admin.

## Code

| Layer | Path |
| --- | --- |
| Page | [`src/features/tenants/presentation/pages/tenants.tsx`](../../../src/features/tenants/presentation/pages/tenants.tsx) |
| Routing | [`src/routes/app.tenants.tsx`](../../../src/routes/app.tenants.tsx) |
| Query hooks | [`src/shared/infrastructure/lib/queries/tenants.ts`](../../../src/shared/infrastructure/lib/queries/tenants.ts) |
| Server function | [`src/functions/tenants.ts`](../../../src/functions/tenants.ts) `listTenants` |
| Use case | [`src/server/tenants/application/use-cases/get-all-tenants.use-case.ts`](../../../src/server/tenants/application/use-cases/get-all-tenants.use-case.ts) |
| Repository | [`src/server/tenants/infrastructure/persistence/tenant.repository.ts`](../../../src/server/tenants/infrastructure/persistence/tenant.repository.ts) |
| Tests | [`tests/functions/server-functions-users-tenants.test.ts`](../../../tests/functions/server-functions-users-tenants.test.ts), [`tests/routes/access-denied.test.tsx`](../../../tests/routes/access-denied.test.tsx) |

## Behavior

- The Start app serves `/app/tenants` and renders congregation cards with create, edit, archive, invite, and coordinator controls
- The list server function returns `{ tenants }` and caches `tenants:all` for 15 minutes
- Refresh invalidates the query
- Seed data still includes Acme Corp and Stark Industries
- New congregations start inactive

## Gaps

- No prefetch loader, despite suspense usage and a comment that data is prefetched
- Start list requires admin. A signed-in non-admin sees the access-denied page; the server function still rejects the list. Anonymous visitors redirect to sign-in
- Publisher, profile, and responsibility records are not listed here
