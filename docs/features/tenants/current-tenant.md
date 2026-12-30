# Current tenant

**Status:** implemented  
**Group:** tenants

## Purpose

Resolve the signed-in person’s congregation as the current tenant and enforce membership on tenant-scoped requests.

## Code

| Layer           | Path                                                                                                                                                                                                                                                                                                                                                                                                   |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Resolver        | [`src/server/tenancy/current-tenant.ts`](../../../src/server/tenancy/current-tenant.ts)                                                                                                                                                                                                                                                                                                                |
| Server function | [`src/functions/tenancy.ts`](../../../src/functions/tenancy.ts) `getCurrentTenantFn`                                                                                                                                                                                                                                                                                                                   |
| Dashboard       | [`src/features/app/presentation/pages/dashboard.tsx`](../../../src/features/app/presentation/pages/dashboard.tsx)                                                                                                                                                                                                                                                                                      |
| Tenant files    | [`src/functions/storage.server.ts`](../../../src/functions/storage.server.ts)                                                                                                                                                                                                                                                                                                                          |
| Tests           | [`tests/tenancy/current-tenant.test.ts`](../../../tests/tenancy/current-tenant.test.ts), [`tests/tenancy/tenant-file-membership.test.ts`](../../../tests/tenancy/tenant-file-membership.test.ts), [`tests/tenancy/current-tenant-handler.test.ts`](../../../tests/tenancy/current-tenant-handler.test.ts), [`tests/routes/dashboard-tenant.test.tsx`](../../../tests/routes/dashboard-tenant.test.tsx) |

## Behavior

- A signed-in, non-banned session is required
- A global `admin` resolves with no required membership
- Any other signed-in person resolves the single congregation on `user_tenants`
- The stored tenant management role is `coordinator`. Spanish UI shows «coordinador»
- Tenant file reads require membership of the named congregation, or a global admin. A publisher member of an inactive congregation cannot read those files
- The coordinator of an inactive congregation can read and mutate that congregation’s files before activation
- Tenant file uploads and deletes require the coordinator of that congregation, or a global admin, while the congregation is inactive or active
- Archived congregation tenant files stay closed for every non-admin member, including the coordinator
- The dashboard shows the resolved congregation name
- A member of an inactive congregation still sees the waiting screen
- There is no tenant switcher. One person belongs to one congregation
- Authorization stays on the Start server boundary. A UI route guard is not authorization

## Gaps

- Congregation records in central D1 still need a tenant-scoped data layer
- Leftover membership roles `owner` and `viewer` remain on the table and are not the product model
