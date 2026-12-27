# Multi-tenancy architecture

## Intended design

Product scope: **one tenant is one congregation**. The generic tenant and user admin is the platform underneath.

The schema describes a **central control plane**:

1. `tenants` — congregations
2. `user_tenants` — who belongs to which congregation tenant and with which role
3. `tenant_connections` — metadata for an optional per-tenant database
4. R2 prefixes `tenants/{id}/...` for files
5. A resolved current tenant for the active request

That control plane can host many congregations. Whether congregation records stay in the central D1, move to per-tenant databases, or use a hybrid is a later architecture choice. This document does not choose it.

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

Demo tenants from migration 0001 (`acme`, `stark`) are still the only seeded tenants. They are leftover generic organizations, not congregation records. Local signed-up users currently have **no** `user_tenants` rows. Local and development environments use fake data only.

## Request context

Tenant server functions take the tenant id from the function input. Storage routes take the tenant id from the path (`/api/storage/tenants/:tenantId/...`). Connection update/delete look up by `connectionId`; the tenant id is used for cache invalidation, not for an ownership check.

## Cache interaction

Tenant reads are cached globally (`tenants:all`, `tenant:{id}`), not per caller. Connection lists cache secrets under `tenant:{id}:connections`. There is no per-tenant authorization before those reads. Admin session is required.

## Implications for the congregation product

First users of the congregation product are congregation officers. Publishers are congregation records. A login may link to a publisher; not every publisher has an account. Later publisher access, granted by those officers, is not designed yet.

Before publisher or report modules can hold real data, the platform needs:

1. Authenticated requests
2. A resolved current tenant, where that tenant is one congregation
3. Membership + tenant-role checks
4. A later decision: keep congregation data in the central D1, finish per-tenant databases, or use a hybrid
5. File keys that can only be read by members of that tenant
6. Invite-only onboarding, a real admin bootstrap, confirmed data residency, and the rest of the security bar

Until then, “multi-tenant” means “tables exist”, not “tenants are isolated”. Real congregation personal data stays off. Local and development environments use fake data only.
