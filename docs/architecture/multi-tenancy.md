# Multi-tenancy architecture

## Intended design

The schema describes a **central control plane**:

1. `tenants` — organizations (eventually congregations)
2. `user_tenants` — who belongs to which tenant and with which role
3. `tenant_connections` — how to reach that tenant’s own database
4. R2 prefixes `tenants/{id}/...` for files
5. Optional request header `X-Tenant-ID` for the active tenant

That design would let KH Hub host many congregations while keeping congregation records in separate databases.

## What is implemented

| Piece | Status |
| --- | --- |
| Tenant rows and CRUD API | Implemented |
| Connection metadata CRUD | Implemented |
| Membership APIs | Implemented |
| Opening a tenant database | Not implemented (`TenantDbManager.createClient` returns the connection string only) |
| Tenant-scoped business data | Not implemented |
| Active tenant in the web app | No switcher, no header |
| API membership checks | None |
| Storage isolation on download/delete | Hono still accepts raw keys. Start download, info, and delete stay inside the tenant prefix named in the path. Membership is not consulted |

Demo tenants from migration 0001 (`acme`, `stark`) are still the only seeded organizations. Local signed-up users currently have **no** `user_tenants` rows.

## Request context

[`Variables.tenantId`](../../apps/api/src/shared/domain/types.ts) exists on the Hono context and is never assigned. CORS allow-lists `X-Tenant-ID`. The web API client does not send that header.

Tenant routes take the tenant id from the path (`/tenants/:id`, `/storage/tenants/:tenantId/...`) or from a membership body (`tenant_id`). Connection update/delete look up by `connectionId` only; the path `tenantId` is used for cache invalidation, not for an ownership check.

## Cache interaction

Tenant reads are cached globally (`tenants:all`, `tenant:{id}`), not per caller. Connection lists cache secrets under `tenant:{id}:connections`. There is no per-tenant authorization before those reads.

## Implications for the congregation product

Before publisher or report modules can be built, the platform needs:

1. Authenticated requests
2. A resolved current tenant
3. Membership + tenant-role checks
4. A decision: keep congregation data in the central D1, or finish per-tenant databases
5. File keys that can only be read by members of that tenant

Until then, “multi-tenant” means “tables exist”, not “tenants are isolated”.
