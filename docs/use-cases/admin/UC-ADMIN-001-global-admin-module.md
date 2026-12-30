# UC-ADMIN-001 — Manage congregations and global accounts

- **Status:** tested
- **Area:** admin
- **Feature docs:** [global admin module](../../features/admin/global-admin-module.md), [congregation access](../../features/congregations/congregation-access.md)

## Actor and goal

The global administrator creates, edits, and archives congregations, invites people, assigns the coordinator, and manages global accounts. A coordinator activates their congregation. A publisher who enters before activation sees that registration is complete and that the congregation is not yet active. A global admin who belongs to a congregation keeps this module and also enters that congregation as a member.

## Preconditions

- Global admin operations require an admin session
- Coordinator activation requires the assigned coordinator session
- One tenant is one congregation

## Main flow

1. Admin opens `/app/tenants` and creates a congregation
2. The congregation is stored inactive
3. Admin invites people through `/app/invitations`
4. Invited people accept and enter
5. Admin marks an elder and assigns one coordinator from elders of that congregation
6. Coordinator opens `/app/congregation` and activates it
7. Coordinator or admin replaces the coordinator with another elder of the same congregation
8. Admin lists, bans, deletes, or names another admin on `/app/users`

## Failure flows

- Non-admin opens the admin module or calls an admin operation → server rejects
- Activation without a coordinator → congregation stays inactive
- Coordinator change by someone who is neither the current coordinator nor the admin → server rejects
- Assigning or replacing the coordinator with a non-elder member → server rejects
- Admin marks themselves as elder or appoints themselves as coordinator → server rejects
- Archive keeps the congregation row

## Authorization

- Anonymous: deny
- Non-admin admin-module operations: deny
- Coordinator activation: allow for the assigned coordinator
- Admin activation: allow when a coordinator is already assigned
- Coordinator replacement: allow for the current coordinator or the admin

## Acceptance tests

- [x] Create, edit, archive, activation, coordinator, invitation, and waiting publisher — `tests/congregations/global-admin-module.test.ts`
- [x] Admin session required — `tests/functions/congregation-authz.test.ts`
- [x] Admin UI and waiting publisher copy — `tests/routes/congregation-pages.test.tsx`
- [x] Admin create, edit, archive, assign, replace, and activate UI — `tests/routes/congregation-admin-ui.test.tsx`
- [x] Coordinator replacement and activation guards — `tests/congregations/congregation-domain-coverage.test.ts`
- [x] Leftover tenant and membership bypasses — `tests/congregations/leftover-bypass.test.ts`
- [x] Coordinator replace UI — `tests/routes/congregation-admin-ui.test.tsx`
- [x] Elder mark required to assign or replace the coordinator — `tests/congregations/elder-coordinator.test.ts`
- [x] Admin with membership enters as that member and cannot appoint themselves — `tests/congregations/admin-congregation-membership.test.ts`
