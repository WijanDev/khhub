# KH-024 — Switch to file-based routing and layouts

- **Status:** in-progress
- **Priority:** P1
- **Area:** frontend
- **Parent:** KH-020
- **Depends on:** KH-021
- **Plan:** [roadmap/plans/KH-024.md](../plans/KH-024.md)
- **Process:** [unify-tanstack-start.md](../unify-tanstack-start.md) phase 4

## Problem

Routes are assembled by hand in [`apps/web/src/router.tsx`](../../apps/web/src/router.tsx). File-based routing is ignored. `/app` index redirect is defined but not mounted.

## Outcome

- Current URLs exist as files under `src/routes`
- Public, auth, and app layouts work on the root Start app
- `/app` redirects to `/app/dashboard`
- `/app/users`, `/app/tenants`, and `/app/settings` have no trailing slash
- Feature components live under root `src/features`
- `apps/web` stays on code-based routing until cutover

## References

- [docs/architecture/frontend.md](../../docs/architecture/frontend.md)
- [`apps/web/src/features/app/presentation/routing.tsx`](../../apps/web/src/features/app/presentation/routing.tsx)
- Plan: [`roadmap/plans/KH-024.md`](../plans/KH-024.md)
