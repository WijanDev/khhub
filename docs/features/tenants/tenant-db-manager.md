# Tenant database manager

**Status:** stub / unused by the live server functions  
**Group:** tenants

## Purpose

Intended helper for loading a tenant’s active connections and opening a client to that tenant’s database.

## Code

| Layer | Path |
| --- | --- |
| Manager | [`src/server/tenants/infrastructure/persistence/tenant-repo.ts`](../../../src/server/tenants/infrastructure/persistence/tenant-repo.ts) |
| Tests | [`tests/server/tenants/tenant-repo.test.ts`](../../../tests/server/tenants/tenant-repo.test.ts) |
| Live CRUD instead | [`tenant.repository.ts`](../../../src/server/tenants/infrastructure/persistence/tenant.repository.ts) |

## Behavior

- Reads `tenant_connections` with raw D1 SQL
- Decrypts encrypted `connection_string` values when constructed with `AUTH_SECRET`; seed plaintext stays readable
- Caches connections in a process `Map`
- `createClient` returns `{ connection, connectionString }` and does not construct PostgreSQL, MySQL, SQLite, or remote D1 clients

## Gaps

- Not wired into server functions or use cases
- In-memory map is useless across Worker isolates
- Dual persistence story (Drizzle repository vs raw manager) should be collapsed if a later hybrid opens each congregation’s own database
