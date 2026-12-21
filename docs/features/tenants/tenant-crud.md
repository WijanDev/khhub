# Tenant CRUD

**Status:** server functions implemented; web create/edit/delete missing  
**Group:** tenants

## Purpose

Create, read, update, and delete tenant records.

## Code

| Layer | Path |
| --- | --- |
| Server functions | [`src/functions/tenants.ts`](../../../src/functions/tenants.ts) |
| Schemas | [`src/shared/types/tenant.ts`](../../../src/shared/types/tenant.ts) (`CreateTenantSchema`, `UpdateTenantSchema`, `TenantSchema`) |
| Use cases | [`create-tenant.use-case.ts`](../../../src/server/tenants/application/use-cases/create-tenant.use-case.ts), [`get-tenant-by-id.use-case.ts`](../../../src/server/tenants/application/use-cases/get-tenant-by-id.use-case.ts), [`update-tenant.use-case.ts`](../../../src/server/tenants/application/use-cases/update-tenant.use-case.ts), [`delete-tenant.use-case.ts`](../../../src/server/tenants/application/use-cases/delete-tenant.use-case.ts) |
| Factory | [`tenants-use-cases.ts`](../../../src/server/tenants/tenants-use-cases.ts) |
| Table | [`src/server/db/schema.ts`](../../../src/server/db/schema.ts) (`tenants`) |
| Unused web hooks | [`queries/tenants.ts`](../../../src/shared/infrastructure/lib/queries/tenants.ts) (`useTenant`, create/update/delete mutations) |
| Tests | [`tests/functions/server-functions-users-tenants.test.ts`](../../../tests/functions/server-functions-users-tenants.test.ts) |

## Behavior

| Action | Function | Notes |
| --- | --- | --- |
| Create | `createTenant` | `name` + `slug` (`a-z0-9-`) |
| Read | `getTenant` | Loads connections; missing tenant fails |
| Update | `updateTenant` | Optional `name`, `status`; slug cannot change |
| Delete | `deleteTenant` | Cascades connections and memberships |

Reads use KV (`tenant:{id}`). Writes invalidate tenant list, detail, slug, and connection keys. Calls require an admin session.

## Gaps

- No web forms
- `findBySlug` is unused
- Delete does not clean R2 tenant prefixes
