# KH-020 — Unify the app on TanStack Start

- **Status:** todo
- **Priority:** P1
- **Area:** architecture
- **Process:** [unify-tanstack-start.md](../unify-tanstack-start.md)
- **Use cases:** [UC-PLAT-001](../../docs/use-cases/platform/UC-PLAT-001-unify-tanstack-start.md)
- **Agent loop:** [AGENTS.md](../../AGENTS.md)

## Problem

The product is split across TanStack Start (`apps/web`) and a Hono Worker (`apps/api`) on another origin. That split adds CORS, cross-origin cookies, and two deploys for a single web client.

## Outcome

Follow [unify-tanstack-start.md](../unify-tanstack-start.md) through KH-021–KH-030:

- One root app, one `src/`
- File-based routing
- Server functions for UI data
- Server routes for Better Auth and R2 HTTP
- Hono removed
- Workspaces removed

## Child tickets

KH-021, KH-022, KH-023, KH-024, KH-025, KH-026, KH-027, KH-028, KH-029, KH-030

## References

- [docs/architecture/overview.md](../../docs/architecture/overview.md)
- [`apps/web/src/router.tsx`](../../apps/web/src/router.tsx)
- [`apps/api/src/index.ts`](../../apps/api/src/index.ts)
