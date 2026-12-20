# Tenant CRUD

**Status:** API implemented; web create/edit/delete missing  
**Group:** tenants

## Purpose

Create, read, update, and delete tenant records.

## Code

| Layer | Path |
| --- | --- |
| API router | [`apps/api/src/features/tenants/presentation/router.ts`](../../../apps/api/src/features/tenants/presentation/router.ts) |
| Schemas | [`packages/shared/src/types/tenant.ts`](../../../packages/shared/src/types/tenant.ts) (`CreateTenantSchema`, `UpdateTenantSchema`, `TenantSchema`) |
| Use cases | [`create-tenant.use-case.ts`](../../../apps/api/src/features/tenants/application/use-cases/create-tenant.use-case.ts), [`get-tenant-by-id.use-case.ts`](../../../apps/api/src/features/tenants/application/use-cases/get-tenant-by-id.use-case.ts), [`update-tenant.use-case.ts`](../../../apps/api/src/features/tenants/application/use-cases/update-tenant.use-case.ts), [`delete-tenant.use-case.ts`](../../../apps/api/src/features/tenants/application/use-cases/delete-tenant.use-case.ts) |
| Factory | [`tenants-use-cases.ts`](../../../apps/api/src/features/tenants/application/use-cases/tenants-use-cases.ts) |
| Table | [`apps/api/src/shared/infrastructure/db/schema.ts`](../../../apps/api/src/shared/infrastructure/db/schema.ts) (`tenants`) |
| Unused web hooks | [`queries/tenants.ts`](../../../apps/web/src/shared/infrastructure/lib/queries/tenants.ts) (`useTenant`, create/update/delete mutations) |

## Behavior

| Action | Route | Notes |
| --- | --- | --- |
| Create | `POST /tenants` | `name` + `slug` (`a-z0-9-`); 201 |
| Read | `GET /tenants/:id` | Loads connections; 404 if missing; param not Zod-validated |
| Update | `PUT /tenants/:id` | Optional `name`, `status`; slug cannot change |
| Delete | `DELETE /tenants/:id` | Cascades connections and memberships |

Reads use KV (`tenant:{id}`). Writes invalidate tenant list, detail, slug, and connection keys.

## Gaps

- Unauthenticated
- No web forms
- `findBySlug` is unused
- Delete does not clean R2 tenant prefixes
