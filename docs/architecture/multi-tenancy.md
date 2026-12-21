# Multi-tenancy architecture

## Intended design

The schema describes a **central control plane**:

1. `tenants` — organizations (eventually congregations)
2. `user_tenants` — who belongs to which tenant and with which role
3. `tenant_connections` — how to reach that tenant’s own database
4. R2 prefixes `tenants/{id}/...` for files
5. A resolved current tenant for the active request

That design would let KH Hub host many congregations while keeping congregation records in separate databases.

## What is implemented

| Piece | Status |
| --- | --- |
| Tenant rows and CRUD | Implemented as admin server functions |
| Connection metadata CRUD | Implemented as admin server functions |
| Membership writes | Implemented as admin server functions |
| Opening a tenant database | Not implemented (`TenantDbManager.createClient` returns the connection string only) |
| Tenant-scoped business data | Not implemented |
| Active tenant in the web app | No switcher |
| Membership checks | None |
| Storage isolation on download/delete | Start download, info, and delete stay inside the tenant prefix named in the path. Membership is not consulted |

Demo tenants from migration 0001 (`acme`, `stark`) are still the only seeded organizations. Local signed-up users currently have **no** `user_tenants` rows.

## Request context

Tenant server functions take the tenant id from the function input. Storage routes take the tenant id from the path (`/api/storage/tenants/:tenantId/...`). Connection update/delete look up by `connectionId`; the tenant id is used for cache invalidation, not for an ownership check.

## Cache interaction

Tenant reads are cached globally (`tenants:all`, `tenant:{id}`), not per caller. Connection lists cache secrets under `tenant:{id}:connections`. There is no per-tenant authorization before those reads. Admin session is required.

## Implications for the congregation product

Before publisher or report modules can be built, the platform needs:

1. Authenticated requests
2. A resolved current tenant
3. Membership + tenant-role checks
4. A decision: keep congregation data in the central D1, or finish per-tenant databases
5. File keys that can only be read by members of that tenant

Until then, “multi-tenant” means “tables exist”, not “tenants are isolated”.
