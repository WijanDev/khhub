# Congregation access

**Status:** implemented  
**Group:** congregations

## Purpose

Tell a signed-in congregation member whether registration is complete and whether the congregation is active. Let the coordinator activate an inactive congregation and replace the coordinator with another elder of the same congregation.

## Code

| Layer | Path |
| --- | --- |
| Page | [`src/features/congregations/presentation/pages/congregation-access.tsx`](../../../src/features/congregations/presentation/pages/congregation-access.tsx) |
| Route | [`src/routes/app.congregation.tsx`](../../../src/routes/app.congregation.tsx) |
| Server function | [`src/functions/congregations.ts`](../../../src/functions/congregations.ts) `getCongregationAccessFn`, `activateCongregationFn`, `listOwnCongregationMembersFn`, `replaceCoordinatorFn` |
| Tests | [`tests/congregations/global-admin-module.test.ts`](../../../tests/congregations/global-admin-module.test.ts), [`tests/congregations/admin-congregation-membership.test.ts`](../../../tests/congregations/admin-congregation-membership.test.ts), [`tests/routes/congregation-pages.test.tsx`](../../../tests/routes/congregation-pages.test.tsx), [`tests/routes/congregation-admin-ui.test.tsx`](../../../tests/routes/congregation-admin-ui.test.tsx), [`tests/routes/admin-congregation-member-ui.test.tsx`](../../../tests/routes/admin-congregation-member-ui.test.tsx) |

## Behavior

- `/app/congregation` requires a session
- A global admin with no congregation membership who opens this page is directed to manage congregations from the congregations page
- A global admin who belongs to a congregation opens this page as that member and still keeps the global admin module
- Inside that congregation the admin sees what the congregation role allows, plus admin extras
- A publisher who belongs to an inactive congregation sees that registration is complete and that the congregation is not yet active
- If the admin’s congregation is inactive, the admin does not see that waiting screen
- The assigned coordinator can activate that congregation
- The assigned coordinator can list members of the same congregation and replace the coordinator with another elder
- A non-elder member cannot become the coordinator
- The admin cannot mark themselves as elder or appoint themselves as coordinator. Another coordinator or another admin appointment still follows the existing elder rule
- Activation fails while no coordinator is assigned
- The server checks the session and the caller’s membership. A UI guard is not authorization
- Member lists and coordinator membership writes for one congregation go through the tenant-scoped data layer
