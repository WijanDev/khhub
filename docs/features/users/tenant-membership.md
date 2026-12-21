# Tenant membership

**Status:** server functions implemented; web UI missing  
**Group:** users

## Purpose

Attach a user to a tenant, change their tenant role, or remove them.

## Code

| Layer | Path |
| --- | --- |
| Server functions | [`src/functions/users.ts`](../../../src/functions/users.ts) `addUserToTenant`, `updateUserRole`, `removeUserFromTenant` |
| Schemas | [`src/shared/types/user.ts`](../../../src/shared/types/user.ts) (`AddUserToTenantSchema`, `UpdateUserRoleSchema`) |
| Use cases | [`add-user-to-tenant.use-case.ts`](../../../src/server/users/application/use-cases/add-user-to-tenant.use-case.ts), [`update-user-role.use-case.ts`](../../../src/server/users/application/use-cases/update-user-role.use-case.ts), [`remove-user-from-tenant.use-case.ts`](../../../src/server/users/application/use-cases/remove-user-from-tenant.use-case.ts) |
| Table | [`src/server/db/schema.ts`](../../../src/server/db/schema.ts) (`user_tenants`) |
| Tests | [`tests/functions/server-functions-users-tenants.test.ts`](../../../tests/functions/server-functions-users-tenants.test.ts) |

## Behavior

| Action | Function | Result |
| --- | --- | --- |
| Add | `addUserToTenant` `{ tenant_id, role? }` | Membership; default role `member` |
| Change role | `updateUserRole` `{ role }` | Updated membership or missing |
| Remove | `removeUserFromTenant` | Removed membership or missing |

Roles: `owner`, `admin`, `member`, `viewer`. Cache keys for the user and tenant user lists are invalidated. Calls require an admin session.

## Gaps

- No UI
- Insert does not pre-check that user and tenant exist (FK errors become failures)
- Unique `(user_id, tenant_id)` was dropped in later migrations
- Membership is never consulted for authorization
