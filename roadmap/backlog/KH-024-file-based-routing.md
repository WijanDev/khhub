# KH-024 — Switch to file-based routing and layouts

- **Status:** backlog
- **Priority:** P1
- **Area:** frontend
- **Parent:** KH-020
- **Depends on:** KH-021
- **Process:** [unify-tanstack-start.md](../unify-tanstack-start.md) phase 4

## Problem

Routes are assembled by hand in [`apps/web/src/router.tsx`](../../apps/web/src/router.tsx). File-based routing is ignored. `/app` index redirect is defined but not mounted.

## Outcome

- Current URLs exist as files under `src/routes`
- Public, auth, and app layouts work
- `/app` redirects to `/app/dashboard`
- Existing pages under `apps/web/src/features` are reused from `src/features`

## References

- [docs/architecture/frontend.md](../../docs/architecture/frontend.md)
- [`apps/web/src/features/app/presentation/routing.tsx`](../../apps/web/src/features/app/presentation/routing.tsx)
