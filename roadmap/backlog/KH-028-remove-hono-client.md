# KH-028 — Point the UI at server functions and remove Hono

- **Status:** backlog
- **Priority:** P1
- **Area:** frontend
- **Parent:** KH-020
- **Depends on:** KH-026, KH-027
- **Process:** [unify-tanstack-start.md](../unify-tanstack-start.md) phase 8

## Problem

Loaders and Query hooks call `hc<ApiType>` through [`api-client.ts`](../../apps/web/src/shared/infrastructure/lib/api-client.ts). The web package depends on `hono` only for that client.

## Outcome

- Users/tenants loaders and hooks call server functions
- `api-client.ts` is deleted
- No remaining `hono`, `@hono/zod-validator`, or `@khhub/api` imports

## References

- [`apps/web/src/shared/infrastructure/lib/queries/users.ts`](../../apps/web/src/shared/infrastructure/lib/queries/users.ts)
- [`apps/web/src/shared/infrastructure/lib/queries/tenants.ts`](../../apps/web/src/shared/infrastructure/lib/queries/tenants.ts)
- [`apps/web/src/features/public/presentation/pages/home.tsx`](../../apps/web/src/features/public/presentation/pages/home.tsx)
