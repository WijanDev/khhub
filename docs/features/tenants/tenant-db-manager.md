# Tenant database manager

**Status:** stub / unused by the live API  
**Group:** tenants

## Purpose

Intended helper for loading a tenant’s active connections and opening a client to that tenant’s database.

## Code

| Layer | Path |
| --- | --- |
| Manager | [`apps/api/src/features/tenants/infrastructure/persistence/tenant-repo.ts`](../../../apps/api/src/features/tenants/infrastructure/persistence/tenant-repo.ts) |
| Tests | [`apps/api/tests/features/tenants/infrastructure/persistence/tenant-repo.test.ts`](../../../apps/api/tests/features/tenants/infrastructure/persistence/tenant-repo.test.ts) |
| Live CRUD instead | [`tenant.repository.ts`](../../../apps/api/src/features/tenants/infrastructure/persistence/tenant.repository.ts) |

## Behavior

- Reads `tenant_connections` with raw D1 SQL
- Caches connections in a process `Map`
- `createClient` returns `{ connection, connectionString }` and does not construct PostgreSQL, MySQL, SQLite, or remote D1 clients

## Gaps

- Not wired into routers or use cases
- In-memory map is useless across Worker isolates
- Dual persistence story (Drizzle repository vs raw manager) should be collapsed when multi-database tenancy is actually built
