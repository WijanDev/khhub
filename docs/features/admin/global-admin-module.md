# Global admin module

**Status:** implemented  
**Group:** admin

## Purpose

Give the global `admin` a reserved module to create, edit, and archive congregations, invite people, assign the coordinator, and manage global accounts.

## Code

| Layer | Path |
| --- | --- |
| Domain | [`src/server/congregations/congregations.ts`](../../../src/server/congregations/congregations.ts) |
| Server functions | [`src/functions/congregations.ts`](../../../src/functions/congregations.ts) |
| Congregation UI | [`src/features/tenants/presentation/pages/tenants.tsx`](../../../src/features/tenants/presentation/pages/tenants.tsx) |
| Account UI | [`src/features/users/presentation/pages/users.tsx`](../../../src/features/users/presentation/pages/users.tsx) |
| Waiting UI | [`src/features/congregations/presentation/pages/congregation-access.tsx`](../../../src/features/congregations/presentation/pages/congregation-access.tsx) |
| Tests | [`tests/congregations/global-admin-module.test.ts`](../../../tests/congregations/global-admin-module.test.ts), [`tests/congregations/elder-coordinator.test.ts`](../../../tests/congregations/elder-coordinator.test.ts), [`tests/congregations/congregation-domain-coverage.test.ts`](../../../tests/congregations/congregation-domain-coverage.test.ts), [`tests/functions/congregation-authz.test.ts`](../../../tests/functions/congregation-authz.test.ts), [`tests/functions/congregations-coverage.test.ts`](../../../tests/functions/congregations-coverage.test.ts), [`tests/routes/congregation-pages.test.tsx`](../../../tests/routes/congregation-pages.test.tsx), [`tests/routes/congregation-admin-ui.test.tsx`](../../../tests/routes/congregation-admin-ui.test.tsx), [`tests/browser/global-admin.browser.test.ts`](../../../tests/browser/global-admin.browser.test.ts) |

## Behavior

- The module is available only to the global `admin`. Server functions reject anonymous, banned, and non-admin callers
- Creating a congregation stores name and slug and leaves the congregation `inactive`
- Editing updates the congregation name. Archive sets status `archived` and keeps the row. Congregations are not deleted
- The admin invites anyone through the existing invitation flow
- A congregation cannot activate until it has a coordinator. The coordinator is the normal activator. The admin can activate if needed
- Stored tenant management role is `coordinator`. Spanish UI shows «coordinador». Global admin stays `admin`
- After a coordinator is assigned, a congregation has exactly one coordinator. Replacing the coordinator assigns another elder of the same congregation in the same operation
- Only the current coordinator or the admin can change the coordinator
- Membership stores a minimal elder mark. The admin can mark a member as an elder. Assigning or replacing the coordinator requires that mark. A non-elder member is rejected
- A global admin may belong to one congregation, keep this module, and enter that congregation as a member. The admin cannot appoint themselves. What this module shows about other congregations stays as it is until a later module-by-module change
- Accepting a coordinator invitation stores the elder mark on that membership
- Leftover tenant update cannot change lifecycle status. Leftover membership add, role change, remove, and user delete cannot assign, demote, or remove the coordinator
- Account management lists users, bans, deletes, and names another `admin`
- Publisher, profile, and responsibility modules are not part of this module. The elder mark is only the membership flag needed to assign or replace the coordinator

## Gaps

- Current-tenant resolution and membership enforcement on other requests remain a later change
- Congregation profile and responsibility records are not implemented. The elder mark is not a full profile. Publishers are a separate congregation module
