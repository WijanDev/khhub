# Dashboard

**Status:** placeholder UI  
**Group:** app

## Purpose

Landing page after sign-in. Intended to summarize congregation or tenant activity.

## Code

| Layer | Path |
| --- | --- |
| Page | [`src/features/app/presentation/pages/dashboard.tsx`](../../../src/features/app/presentation/pages/dashboard.tsx) |
| Routing | [`src/routes/app.dashboard.tsx`](../../../src/routes/app.dashboard.tsx) |
| Tests | [`tests/routes/pages.test.tsx`](../../../tests/routes/pages.test.tsx) |

## Behavior

- Route: `/app/dashboard` (parent `/app` requires a session)
- Greets the user with the session name
- Shows the resolved current congregation for a signed-in member
- Shows hardcoded stats (for example `2,543` users, `48` tenants) and hardcoded activity
- A member of an inactive congregation sees that registration is complete and that the congregation is not yet active
- Quick-action buttons have no handlers

## Gaps

- No server function for metrics
- Numbers are not derived from users/tenants lists
- Not useful as an operational home screen yet
