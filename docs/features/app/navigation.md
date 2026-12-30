# App navigation

**Status:** implemented shell; no role or tenant awareness  
**Group:** app  
**Use case:** [UC-APP-001](../../use-cases/app/UC-APP-001-open-authenticated-app.md)

## Purpose

Authenticated chrome: header, sidebar, mobile drawer, and links to dashboard, tenants, users, invitations, and settings.

## Code

| Layer | Path |
| --- | --- |
| App layout + guard | [`src/features/app/presentation/layout.tsx`](../../../src/features/app/presentation/layout.tsx) |
| Routing | [`src/routes/app.tsx`](../../../src/routes/app.tsx) |
| Sidebar | [`src/features/app/presentation/ui/app-sidebar.tsx`](../../../src/features/app/presentation/ui/app-sidebar.tsx) |
| Nav links | [`src/features/app/presentation/ui/app-navigation.tsx`](../../../src/features/app/presentation/ui/app-navigation.tsx) |
| User chip | [`src/features/app/presentation/ui/user-info.tsx`](../../../src/features/app/presentation/ui/user-info.tsx) |
| Sign out | [`src/features/app/presentation/ui/signout.tsx`](../../../src/features/app/presentation/ui/signout.tsx) |
| Root header | [`src/shared/presentation/routing/root.tsx`](../../../src/shared/presentation/routing/root.tsx) |
| Access-denied page | [`src/features/app/presentation/ui/route-error.tsx`](../../../src/features/app/presentation/ui/route-error.tsx) |
| Sidebar state | [`src/shared/application/stores/app-store.ts`](../../../src/shared/application/stores/app-store.ts) |
| Tests | [`tests/routes/guards.test.ts`](../../../tests/routes/guards.test.ts), [`tests/routes/adapters.test.ts`](../../../tests/routes/adapters.test.ts) |

## Behavior

- Anonymous `/app/*` redirects to `/auth/signin`
- Sidebar shows the signed-in user and five destinations for every role: dashboard, tenants, users, invitations, and settings
- Mobile: overlay + toggle stored in Zustand
- [`src/routes/app.index.tsx`](../../../src/routes/app.index.tsx) redirects `/app` to `/app/dashboard`

## Gaps

- Users, Invitations, and Tenants are not hidden by role in the UI. Users and tenants server functions require an admin session. Invitation create requires an admin or coordinator. A rejected signed-in person stays in this shell and sees the access-denied page, with links home and to the dashboard
- No tenant switcher
