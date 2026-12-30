# UC-TENANT-002 — Resolve the current tenant and enforce membership

- **Status:** tested
- **Area:** tenants
- **Feature docs:** [current tenant](../../features/tenants/current-tenant.md), [tenant membership](../../features/users/tenant-membership.md), [tenant files](../../features/storage/tenant-files.md)

## Actor and goal

A signed-in person uses the congregation they belong to. The server resolves that congregation as the current tenant and rejects callers who are not members of a named congregation.

## Preconditions

- Valid session
- One tenant is one congregation
- A person belongs to one congregation
- The stored tenant management role is `coordinator`
- Global administration stays `admin`

## Main flow

1. A signed-in member calls a tenant-scoped operation or opens the dashboard
2. The server loads the caller’s single `user_tenants` row and the matching congregation
3. The current tenant is that congregation
4. A member of an active congregation can read that congregation’s files
5. The coordinator of that congregation can upload or delete those files
6. The coordinator of an inactive congregation can read and mutate that congregation’s files before activation
7. A global admin with membership resolves that congregation as the current tenant and keeps the admin flag
8. A global admin without membership still resolves as admin with no current tenant and can manage any congregation’s files

## Failure flows

- Anonymous caller → unauthorized
- Banned caller → forbidden
- Signed-in person with no membership → no current tenant; tenant-scoped operations forbidden
- Member of congregation A names congregation B → forbidden
- Publisher mutates tenant files → forbidden
- Publisher member of an inactive congregation → current tenant is still resolved; waiting screen stays; tenant files stay closed
- Global admin member of an inactive congregation → current tenant is resolved; waiting screen stays hidden
- Member of an archived congregation, including the coordinator → tenant files stay closed

## Authorization

- Anonymous: deny
- Banned: deny
- Member: allow current-tenant reads for the assigned active congregation
- Coordinator: allow reads and mutations for the assigned congregation while it is inactive or active
- Coordinator of an archived congregation: deny tenant files
- Global admin: allow global file extras, including archived congregations. Membership still resolves when the admin belongs to a congregation
- UI route guard: not authorization

## Acceptance tests

- [x] Resolve member, coordinator, admin, and missing membership — `tests/tenancy/current-tenant.test.ts`
- [x] Membership and coordinator mutation checks — `tests/tenancy/current-tenant.test.ts`
- [x] Inactive publisher stays visible and cannot use tenant files — `tests/tenancy/current-tenant.test.ts`
- [x] Inactive coordinator can read and mutate tenant files before activation — `tests/tenancy/current-tenant.test.ts`
- [x] Archived congregation tenant files stay closed for non-admin members, including the coordinator — `tests/tenancy/current-tenant.test.ts`
- [x] Tenant file membership on storage handlers — `tests/tenancy/tenant-file-membership.test.ts`
- [x] Inactive coordinator and archived coordinator file handlers — `tests/tenancy/tenant-file-membership.test.ts`
- [x] Current-tenant server handler — `tests/tenancy/current-tenant-handler.test.ts`
- [x] Dashboard shows the resolved congregation — `tests/routes/dashboard-tenant.test.tsx`
- [x] Admin membership resolves as current tenant and dashboard — `tests/congregations/admin-congregation-membership.test.ts`, `tests/routes/admin-congregation-member-ui.test.tsx`
