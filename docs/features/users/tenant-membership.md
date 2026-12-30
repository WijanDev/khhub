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
| Add | `addUserToTenant` `{ tenant_id, role? }` | Membership; default role `member`. Cannot assign `coordinator` |
| Change role | `updateUserRole` `{ role }` | Updated membership or missing. Cannot promote to `coordinator` or demote the current coordinator |
| Remove | `removeUserFromTenant` | Removed membership or missing. Cannot remove the current coordinator |

Roles: `owner`, `coordinator`, `member`, `viewer`. The stored tenant management identifier is `coordinator`. It is not stored as `admin`, administrador, or `coordinador`. Role labels are translatable: Spanish shows `coordinator` as «coordinador»; English shows «coordinator». Global application administration stays on `user.role = admin`. A coordinator manages only their own tenant. Cache keys for the user and tenant user lists are invalidated. Membership add, role change, and remove currently require a global admin session. Coordinator assignment and replacement go through `assignCoordinatorFn` and `replaceCoordinatorFn`. If the admin removes the coordinator, another elder of the same congregation is assigned in that same replace operation. Membership also stores a minimal elder mark used by coordinator assignment. Invitation create consults coordinator membership. Current-tenant resolution and tenant files consult membership. Global admin APIs still require the global `admin` session. Membership role labels are ready for the missing membership UI.

## Gaps

- No UI
- Insert does not pre-check that user and tenant exist (FK errors become failures)
- Unique `(user_id, tenant_id)` was dropped in later migrations
- Global admin tenant CRUD still requires a global admin session
