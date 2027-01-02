# Dashboard

**Status:** implemented home screen  
**Group:** app

## Purpose

Landing page after sign-in. Greets the signed-in person, shows the resolved congregation, and links to the screens that account can already open.

## Code

| Layer | Path |
| --- | --- |
| Page | [`src/features/app/presentation/pages/dashboard.tsx`](../../../src/features/app/presentation/pages/dashboard.tsx) |
| Routing | [`src/routes/app.dashboard.tsx`](../../../src/routes/app.dashboard.tsx) |
| Tests | [`tests/routes/pages.test.tsx`](../../../tests/routes/pages.test.tsx), [`tests/routes/dashboard-tenant.test.tsx`](../../../tests/routes/dashboard-tenant.test.tsx), [`tests/routes/admin-congregation-member-ui.test.tsx`](../../../tests/routes/admin-congregation-member-ui.test.tsx), [`tests/routes/dashboard-settings-ui.test.tsx`](../../../tests/routes/dashboard-settings-ui.test.tsx) |

## Behavior

- Route: `/app/dashboard` (parent `/app` requires a session)
- Dashboard cards use the shared light paper surfaces
- Greets the user with the session name
- Shows the resolved current congregation for a signed-in member, including a global admin who belongs to a congregation
- A member of an inactive congregation sees that registration is complete and that the congregation is not yet active
- A global admin whose congregation is inactive does not see that waiting screen
- Does not show placeholder counts or fake recent activity
- Links follow existing screens: settings for every signed-in person; congregation status for members and for a global admin who belongs to a congregation; congregations and users for a global admin; invite for a global admin or coordinator

## Gaps

- Congregation modules such as meetings, assignments, and reports are not started, so the dashboard does not summarize that activity
