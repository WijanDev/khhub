# Tenant-scoped data

**Status:** implemented  
**Group:** tenants

## Purpose

Keep congregation reads and writes on central D1 `khhub-start-db`, bound to one tenant. Callers do not pass SQL. The layer builds each statement and injects the scoped `tenant_id`. Congregation file keys stay under `tenants/{id}/files/`.

Each congregation module adds the tables that module needs. Publishers reads and writes go through this layer. This layer does not create the tables.

## Code

| Layer | Path |
| --- | --- |
| Data layer | [`src/server/tenancy/tenant-data.ts`](../../../src/server/tenancy/tenant-data.ts) |
| Congregation domain | [`src/server/congregations/congregations.ts`](../../../src/server/congregations/congregations.ts) |
| Invitations | [`src/server/invitations/invitations.ts`](../../../src/server/invitations/invitations.ts) |
| Tenant files | [`src/server/storage/application/use-cases/upload-tenant-file.use-case.ts`](../../../src/server/storage/application/use-cases/upload-tenant-file.use-case.ts), [`list-tenant-files.use-case.ts`](../../../src/server/storage/application/use-cases/list-tenant-files.use-case.ts) |
| Tests | [`tests/tenancy/tenant-scoped-data.test.ts`](../../../tests/tenancy/tenant-scoped-data.test.ts) |

## Behavior

- `createTenantScopedData(client, tenantId)` binds every congregation read and write to that tenant
- `select`, `insert`, `update`, and `batchUpdate` build the SQL. Callers pass table, columns, and bound values only
- Every `select` and `update` adds `WHERE tenant_id = ?` with the scoped tenant
- Every `insert` writes the scoped `tenant_id`. A caller `tenant_id` for another congregation is rejected
- An `update` cannot reassign `tenant_id`
- Table and column names must be simple identifiers
- The only join is `user_tenants` to `user` for member names and emails
- An empty tenant id is rejected
- Congregation member lists, coordinator assignment, invitation writes for one congregation, and invitation membership inserts go through this layer
- Control-plane lookups that resolve the caller by `user_id`, or that load a tenant row by `tenants.id`, stay on the unscoped client
- Tenant file upload and list use `tenants/{tenantId}/files`. Download, info, and delete still reject a key outside that prefix
- Auth, tenants, memberships, and connection metadata stay on the same central D1 control plane
- Tenant databases are not opened. Hybrid routing is later work
- Local and development data stay fake

## Gaps

- Families, groups, meetings, territories, field service reports, and assignments tables are not in the schema yet. Each module will add its own tables and must read and write them through this layer
