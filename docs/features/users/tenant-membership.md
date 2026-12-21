# Tenant membership

**Status:** API implemented; web UI missing; root Start membership writes use admin server functions  
**Group:** users

## Purpose

Attach a user to a tenant, change their tenant role, or remove them.

## Code

| Layer | Path |
| --- | --- |
| API routes | [`apps/api/src/features/users/presentation/router.ts`](../../../apps/api/src/features/users/presentation/router.ts) `POST/PUT/DELETE /users/:id/tenants...` |
| Schemas | [`src/shared/types/user.ts`](../../../src/shared/types/user.ts) (`AddUserToTenantSchema`, `UpdateUserRoleSchema`) |
| Use cases | [`add-user-to-tenant.use-case.ts`](../../../src/server/users/application/use-cases/add-user-to-tenant.use-case.ts), [`update-user-role.use-case.ts`](../../../src/server/users/application/use-cases/update-user-role.use-case.ts), [`remove-user-from-tenant.use-case.ts`](../../../src/server/users/application/use-cases/remove-user-from-tenant.use-case.ts) |
| Table | [`src/server/db/schema.ts`](../../../src/server/db/schema.ts) (`user_tenants`) |
| Tests | [`apps/api/tests/features/users/presentation/router.test.ts`](../../../apps/api/tests/features/users/presentation/router.test.ts) |

## Behavior

| Action | Request | Result |
| --- | --- | --- |
| Add | `POST /users/:id/tenants` `{ tenant_id, role? }` | 201 membership; default role `member` |
| Change role | `PUT /users/:id/tenants/:tenantId` `{ role }` | Updated membership or 404 |
| Remove | `DELETE /users/:id/tenants/:tenantId` | Removed membership or 404 |

Roles: `owner`, `admin`, `member`, `viewer`. Cache keys for the user and tenant user lists are invalidated.

## Gaps

- No UI
- Unauthenticated Hono routes; root Start functions require admin
- Insert does not pre-check that user and tenant exist (FK errors become 500)
- Unique `(user_id, tenant_id)` was dropped in later migrations
- Membership is never consulted for authorization
