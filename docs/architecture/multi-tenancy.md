# Multi-tenancy architecture

## Confirmed design

Product scope: **one tenant is one congregation**. The generic tenant and user admin is the platform underneath.

Congregation records **start in the central D1** `khhub-start-db`. Each congregation row is scoped by `tenant_id` and is read and written through the **tenant-scoped data layer** in [`src/server/tenancy/tenant-data.ts`](../../src/server/tenancy/tenant-data.ts). Auth, tenants, memberships, and connection metadata stay on that same D1 control plane. Each congregation module adds the tables that module needs; those tables are not created ahead of the module.

A **later hybrid** keeps that central D1 as the control plane and gives each congregation its own database. Migration stays bounded if `tenant_id`, the tenant-scoped access layer, and tenant-bound R2 keys (`tenants/{id}/...`) are kept from the start.

This decision does not add a congregation schema and does not open tenant databases. `tenant_connections` and `TenantDbManager` remain leftover metadata and an unused helper until a later hybrid-routing change.

The schema already describes a **central control plane**:

1. `tenants` — congregations
2. `user_tenants` — who belongs to which congregation tenant and with which role. The stored tenant management identifier is `coordinator`. Spanish UI shows «coordinador». The global application administrator stays `admin`. `is_elder` is the minimal elder mark required to assign or replace the coordinator
3. `tenant_connections` — leftover metadata for a possible per-tenant database
4. R2 prefixes `tenants/{id}/...` for files
5. A resolved current tenant for the active request, taken from the caller’s single congregation membership

That control plane can host many congregations. Congregation records start on the same D1, scoped by `tenant_id`.

## What is implemented

| Piece | Status |
| --- | --- |
| Tenant rows and CRUD | Implemented as admin server functions. New congregations start inactive. Archive keeps the row |
| Connection metadata CRUD | Implemented as admin server functions |
| Membership writes | Implemented as global admin server functions and invitation acceptance. Stored tenant management role is `coordinator` |
| Invite-only onboarding | Implemented. Public signup is closed |
| Opening a tenant database | Not implemented (`TenantDbManager.createClient` returns the connection string only) |
| Congregation tables in central D1 | Not implemented. Each module will add its own tables |
| Tenant-scoped data layer | Implemented. Congregation reads and writes bind `WHERE tenant_id` to the scoped tenant and reject a missing, widened, or negated tenant filter |
| Hybrid per-congregation databases | Later; not implemented |
| Active tenant in the web app | No switcher |
| Current tenant | Implemented. A signed-in person, including a global admin, resolves their single congregation when membership exists. A global admin without membership still resolves as admin |
| Membership checks | Invitation create, coordinator activation, congregation waiting state, current-tenant resolution, and tenant files consult membership |
| Storage isolation on download/delete | Start download, info, and delete stay inside the tenant prefix named in the path. Membership of that congregation is required, unless the caller is a global admin. The coordinator of an inactive congregation may use those files before activation. Publisher members of an inactive congregation cannot. Archived congregation files stay closed for every non-admin member, including the coordinator |

Demo tenants from migration 0001 (`acme`, `stark`) are still the only seeded tenants. They are leftover generic organizations, not congregation records. Invitation acceptance writes one `user_tenants` row. Local and development environments use fake data only.

## Request context

Authenticated requests resolve the current tenant from the caller’s membership. Tenant server functions take the tenant id from the function input. Storage routes take the tenant id from the path (`/api/storage/tenants/:tenantId/...`) and reject a caller who is not a member of that congregation, unless the caller is a global admin. Connection update/delete look up by `connectionId`; the tenant id is used for cache invalidation, not for an ownership check. Global admin tenant CRUD stays on the admin session.

## Cache interaction

Tenant reads are cached globally (`tenants:all`, `tenant:{id}`), not per caller. Tenant detail and connection cache entries omit `connectionString`. Those admin reads still require a global admin session. Current-tenant resolution is per caller and is not cached.

## Implications for the congregation product

A global admin can invite anyone. A coordinator invites publishers to the assigned congregation. Publishers are congregation records. A login may link to a publisher; not every publisher has an account.

Before publisher or report modules can hold real data, the platform needs:

1. Authenticated requests
2. A resolved current tenant, where that tenant is one congregation
3. Membership + tenant-role checks, using stored `coordinator` as the tenant management role. A coordinator manages only their own congregation
4. Congregation tables in central D1 `khhub-start-db`, scoped by `tenant_id`, through the tenant-scoped data layer. Each module adds its own tables
5. File keys that can only be read by members of that tenant, kept under tenant-bound R2 prefixes
6. Invite-only onboarding, confirmed data residency, and the rest of the security bar. Local first-admin bootstrap is available

A later hybrid can move each congregation’s records to its own database while central D1 stays the control plane. That move stays bounded if `tenant_id`, the access layer, and tenant-bound R2 keys are already in place.

Current-tenant resolution, membership checks, and the tenant-scoped data layer are in place. Congregation module tables are still missing. Until those tables exist, congregation records cannot hold real data. Real congregation personal data stays off. Local and development environments use fake data only.
