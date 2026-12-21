# Tenant connections

**Status:** API implemented; web UI missing; root Start connections use admin server functions  
**Group:** tenants

## Purpose

Store connection metadata for a tenant’s own database (PostgreSQL, MySQL, SQLite, or D1).

## Code

| Layer | Path |
| --- | --- |
| API routes | [`apps/api/src/features/tenants/presentation/router.ts`](../../../apps/api/src/features/tenants/presentation/router.ts) `/tenants/:id/connections` |
| Schemas | [`src/shared/types/tenant.ts`](../../../src/shared/types/tenant.ts) |
| Use cases | [`get-tenant-connections.use-case.ts`](../../../src/server/tenants/application/use-cases/get-tenant-connections.use-case.ts), [`create-connection.use-case.ts`](../../../src/server/tenants/application/use-cases/create-connection.use-case.ts), [`update-connection.use-case.ts`](../../../src/server/tenants/application/use-cases/update-connection.use-case.ts), [`delete-connection.use-case.ts`](../../../src/server/tenants/application/use-cases/delete-connection.use-case.ts) |
| Table | [`schema.ts`](../../../src/server/db/schema.ts) (`tenant_connections`) |
| Unused hook | [`queries/tenants.ts`](../../../apps/web/src/shared/infrastructure/lib/queries/tenants.ts) (`useTenantConnections`) |

## Behavior

- List is cached for 1 hour under `tenant:{id}:connections`
- Create body uses snake_case: `name`, `db_type`, `connection_string`, `is_primary`
- Update/delete identify the row by `connectionId`; path `tenantId` is used for cache only
- Hono responses include the plaintext connection string
- Start function responses omit `connectionString`; D1 still stores the string

## Gaps

- Secrets are not encrypted; Hono responses are not redacted; Start responses omit the string
- No ownership check that the connection belongs to the path tenant
- Nothing in the API opens the remote database
- No UI
- Seed connections from migration 0001 still contain placeholder passwords
