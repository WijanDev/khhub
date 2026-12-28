# Tenant connections

**Status:** server functions implemented; web UI missing  
**Group:** tenants

## Purpose

Store leftover connection metadata for a possible later per-congregation database (PostgreSQL, MySQL, SQLite, or D1). Congregation records start in central D1. The live app does not open those databases.

## Code

| Layer | Path |
| --- | --- |
| Server functions | [`src/functions/tenants.ts`](../../../src/functions/tenants.ts) |
| Schemas | [`src/shared/types/tenant.ts`](../../../src/shared/types/tenant.ts) |
| Use cases | [`get-tenant-connections.use-case.ts`](../../../src/server/tenants/application/use-cases/get-tenant-connections.use-case.ts), [`create-connection.use-case.ts`](../../../src/server/tenants/application/use-cases/create-connection.use-case.ts), [`update-connection.use-case.ts`](../../../src/server/tenants/application/use-cases/update-connection.use-case.ts), [`delete-connection.use-case.ts`](../../../src/server/tenants/application/use-cases/delete-connection.use-case.ts) |
| Table | [`schema.ts`](../../../src/server/db/schema.ts) (`tenant_connections`) |
| Unused hook | [`queries/tenants.ts`](../../../src/shared/infrastructure/lib/queries/tenants.ts) (`useTenantConnections`) |
| Tests | [`tests/functions/server-functions-users-tenants.test.ts`](../../../tests/functions/server-functions-users-tenants.test.ts) |

## Behavior

- List is cached for 1 hour under `tenant:{id}:connections`
- Create body uses snake_case: `name`, `db_type`, `connection_string`, `is_primary`
- Update/delete identify the row by `connectionId`; tenant id is used for cache only
- New and updated strings are encrypted with AES-GCM using a key derived from the Worker secret `AUTH_SECRET` before they are stored in D1
- Seed rows from migration `0001` stay readable as legacy plaintext until they are updated
- KV cache entries and Start function responses omit `connectionString`
- Calls require an admin session

## Gaps

- No ownership check that the connection belongs to the named tenant
- Nothing opens the remote database
- No UI
- Seed connections from migration 0001 still contain placeholder passwords until those rows are rewritten
