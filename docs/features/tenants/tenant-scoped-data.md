# Tenant-scoped data

**Status:** implemented  
**Group:** tenants

## Purpose

Keep congregation reads and writes on central D1 `khhub-start-db`, bound to one tenant. A missing `tenant_id` filter cannot return or change another congregation’s rows. Congregation file keys stay under `tenants/{id}/files/`.

Each congregation module will add the tables that module needs. This layer does not create publishers, groups, or any other congregation record tables.

## Code

| Layer | Path |
| --- | --- |
| Data layer | [`src/server/tenancy/tenant-data.ts`](../../../src/server/tenancy/tenant-data.ts) |
| Congregation domain | [`src/server/congregations/congregations.ts`](../../../src/server/congregations/congregations.ts) |
| Invitations | [`src/server/invitations/invitations.ts`](../../../src/server/invitations/invitations.ts) |
| Tenant files | [`src/server/storage/application/use-cases/upload-tenant-file.use-case.ts`](../../../src/server/storage/application/use-cases/upload-tenant-file.use-case.ts), [`list-tenant-files.use-case.ts`](../../../src/server/storage/application/use-cases/list-tenant-files.use-case.ts) |
| Tests | [`tests/tenancy/tenant-scoped-data.test.ts`](../../../tests/tenancy/tenant-scoped-data.test.ts) |

## Behavior

- `createTenantScopedData(client, tenantId)` binds every congregation statement to that tenant
- A congregation `SELECT`, `UPDATE`, or `DELETE` must have a `WHERE` clause whose `tenant_id = ?` placeholder binds the scoped tenant
- A congregation `INSERT` must set `tenant_id` to the scoped tenant
- `OR`, `UNION`, `NOT`, `CASE`, subqueries, SQL comments, a second statement, a `tenant_id = ?` match outside `WHERE`, and an `UPDATE` that reassigns `tenant_id` are rejected
- After a read, any returned row whose `tenant_id` is not the scoped tenant is rejected
- An empty tenant id is rejected
- A query that omits the `tenant_id` filter is rejected and does not run
- Congregation member lists, coordinator assignment, invitation writes for one congregation, and invitation membership inserts go through this layer
- Control-plane lookups that resolve the caller by `user_id`, or that load a tenant row by `tenants.id`, stay on the unscoped client
- Tenant file upload and list use `tenants/{tenantId}/files`. Download, info, and delete still reject a key outside that prefix
- Auth, tenants, memberships, and connection metadata stay on the same central D1 control plane
- Tenant databases are not opened. Hybrid routing is later work
- Local and development data stay fake

## Gaps

- Congregation module tables are not in the schema yet. Each module will add its own tables and must read and write them through this layer
