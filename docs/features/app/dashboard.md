# Dashboard

**Status:** placeholder UI  
**Group:** app

## Purpose

Landing page after sign-in. Intended to summarize congregation or tenant activity.

## Code

| Layer | Path |
| --- | --- |
| Page | [`apps/web/src/features/app/presentation/pages/dashboard.tsx`](../../../apps/web/src/features/app/presentation/pages/dashboard.tsx) and root [`src/features/app/presentation/pages/dashboard.tsx`](../../../src/features/app/presentation/pages/dashboard.tsx) |
| Routing | [`apps/web/src/features/app/presentation/routing.tsx`](../../../apps/web/src/features/app/presentation/routing.tsx); root [`src/routes/app.dashboard.tsx`](../../../src/routes/app.dashboard.tsx) |
| Tests | [`apps/web/tests/routes/app/dashboard.test.tsx`](../../../apps/web/tests/routes/app/dashboard.test.tsx) |

## Behavior

- Route: `/app/dashboard` (parent `/app` requires a session)
- Greets the user with the session name
- Shows hardcoded stats (for example `2,543` users, `48` tenants) and hardcoded activity
- Quick-action buttons have no handlers

## Gaps

- No API for metrics
- Numbers are not derived from users/tenants lists
- Not useful as an operational home screen yet
