# List tenants

**Status:** implemented (API + web list); Hono API is unauthenticated; root Start list uses an admin server function  
**Group:** tenants  
**Use case:** [UC-TENANT-001](../../use-cases/tenants/UC-TENANT-001-list-tenants.md)

## Purpose

Show every tenant (organization) in the control plane.

## Code

| Layer | Path |
| --- | --- |
| Web page | [`apps/web/src/features/tenants/presentation/pages/tenants.tsx`](../../../apps/web/src/features/tenants/presentation/pages/tenants.tsx) and root [`src/features/tenants/presentation/pages/tenants.tsx`](../../../src/features/tenants/presentation/pages/tenants.tsx) |
| Web routing | [`apps/web/src/features/tenants/presentation/routing.tsx`](../../../apps/web/src/features/tenants/presentation/routing.tsx); root [`src/routes/app.tenants.tsx`](../../../src/routes/app.tenants.tsx) |
| Query hooks | [`apps/web/src/shared/infrastructure/lib/queries/tenants.ts`](../../../apps/web/src/shared/infrastructure/lib/queries/tenants.ts); root [`src/shared/infrastructure/lib/queries/tenants.ts`](../../../src/shared/infrastructure/lib/queries/tenants.ts) |
| Start server function | [`src/functions/tenants.ts`](../../../src/functions/tenants.ts) `listTenants` |
| API route | [`apps/api/src/features/tenants/presentation/router.ts`](../../../apps/api/src/features/tenants/presentation/router.ts) `GET /tenants` |
| Use case | [`src/server/tenants/application/use-cases/get-all-tenants.use-case.ts`](../../../src/server/tenants/application/use-cases/get-all-tenants.use-case.ts) |
| Repository | [`src/server/tenants/infrastructure/persistence/tenant.repository.ts`](../../../src/server/tenants/infrastructure/persistence/tenant.repository.ts) |
| Tests | [`apps/api/tests/features/tenants/presentation/router.test.ts`](../../../apps/api/tests/features/tenants/presentation/router.test.ts), [`apps/web/tests/routes/app/tenants.test.tsx`](../../../apps/web/tests/routes/app/tenants.test.tsx) |

## Behavior

- `apps/web` route `/app/tenants/` renders cards: name, slug, status, createdAt. The root Start app serves `/app/tenants` with no trailing slash.
- API returns `{ tenants }` and caches `tenants:all` for 15 minutes
- Refresh invalidates the query
- Seed data still includes Acme Corp and Stark Industries

## Gaps

- No prefetch loader, despite suspense usage and a comment that data is prefetched
- Create buttons have no handlers
- Cards are not links
- Unauthenticated Hono API; root Start list requires admin
- No filter by membership: every caller sees every tenant
