# App navigation

**Status:** implemented shell; no role or tenant awareness  
**Group:** app  
**Use case:** [UC-APP-001](../../use-cases/app/UC-APP-001-open-authenticated-app.md)

## Purpose

Authenticated chrome: header, sidebar, mobile drawer, and links to dashboard, tenants, users, and settings.

## Code

| Layer | Path |
| --- | --- |
| App layout + guard | [`apps/web/src/features/app/presentation/layout.tsx`](../../../apps/web/src/features/app/presentation/layout.tsx) and root [`src/features/app/presentation/layout.tsx`](../../../src/features/app/presentation/layout.tsx) |
| Routing | [`apps/web/src/features/app/presentation/routing.tsx`](../../../apps/web/src/features/app/presentation/routing.tsx); root [`src/routes/app.tsx`](../../../src/routes/app.tsx) |
| Sidebar | [`apps/web/src/features/app/presentation/ui/app-sidebar.tsx`](../../../apps/web/src/features/app/presentation/ui/app-sidebar.tsx) and root [`src/features/app/presentation/ui/app-sidebar.tsx`](../../../src/features/app/presentation/ui/app-sidebar.tsx) |
| Nav links | [`apps/web/src/features/app/presentation/ui/app-navigation.tsx`](../../../apps/web/src/features/app/presentation/ui/app-navigation.tsx) and root [`src/features/app/presentation/ui/app-navigation.tsx`](../../../src/features/app/presentation/ui/app-navigation.tsx) |
| User chip | [`apps/web/src/features/app/presentation/ui/user-info.tsx`](../../../apps/web/src/features/app/presentation/ui/user-info.tsx) and root [`src/features/app/presentation/ui/user-info.tsx`](../../../src/features/app/presentation/ui/user-info.tsx) |
| Sign out | [`apps/web/src/features/app/presentation/ui/signout.tsx`](../../../apps/web/src/features/app/presentation/ui/signout.tsx) and root [`src/features/app/presentation/ui/signout.tsx`](../../../src/features/app/presentation/ui/signout.tsx) |
| Root header | [`apps/web/src/shared/presentation/routing/root.tsx`](../../../apps/web/src/shared/presentation/routing/root.tsx) and root [`src/shared/presentation/routing/root.tsx`](../../../src/shared/presentation/routing/root.tsx) |
| Sidebar state | [`apps/web/src/shared/application/stores/app-store.ts`](../../../apps/web/src/shared/application/stores/app-store.ts) and root [`src/shared/application/stores/app-store.ts`](../../../src/shared/application/stores/app-store.ts) |
| Tests | [`apps/web/tests/routes/app.test.tsx`](../../../apps/web/tests/routes/app.test.tsx), [`tests/routes/guards.test.ts`](../../../tests/routes/guards.test.ts) |

## Behavior

- Anonymous `/app/*` redirects to `/auth/signin`
- Sidebar shows the signed-in user and four destinations for every role
- Mobile: overlay + toggle stored in Zustand
- On `apps/web`, the `/app` index redirect to dashboard exists in code and tests but is not mounted in [`router.tsx`](../../../apps/web/src/router.tsx)
- On the root Start app, [`src/routes/app.index.tsx`](../../../src/routes/app.index.tsx) mounts that redirect

## Gaps

- Users/Tenants are not admin-only in the UI. Root data calls require an admin session. Hono still does not
- No tenant switcher
- `console.log("session")` remains in the `apps/web` app loader; the root copy drops it
