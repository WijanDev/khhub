# KH-028 — Point the UI at server functions and remove Hono

- **Status:** in-progress
- **Priority:** P1
- **Area:** frontend
- **Parent:** KH-020
- **Depends on:** KH-026, KH-027
- **Process:** [unify-tanstack-start.md](../unify-tanstack-start.md) phase 8
- **Plan:** [plans/KH-028.md](../plans/KH-028.md)
- **Jira:** KH-12

## Problem

The remaining root Start UI still called Hono through [`src/shared/infrastructure/lib/api-client.ts`](../../src/shared/infrastructure/lib/api-client.ts). Users, tenants, cache, auth, and storage already use Start paths. The leftover root caller is the public home `/hello` check on port 8787.

## Outcome

- Root home loads its status through a public Start server function and does not call `localhost:8787`
- Root `src/shared/infrastructure/lib/api-client.ts` is deleted
- Root `src/` has no `hono`, `hono/client`, or `@khhub/api` import
- Root `package.json` drops unused `hono` and `@khhub/api`; `@khhub/shared` remains
- Root users, tenants, cache, auth, and storage keep their existing Start paths
- `apps/web`, `apps/api`, workspaces, and the Hono server stay until KH-029

Implementation is in progress on `feat/KH-028-remove-hono-client`. Evidence lives in [`evidence/KH-028/`](../../evidence/KH-028/). Membership, storage UI, and admin UI stay out of this ticket.

## References

- [`src/features/public/presentation/pages/home.tsx`](../../src/features/public/presentation/pages/home.tsx)
- [`src/functions/hello.ts`](../../src/functions/hello.ts)
- [`src/shared/infrastructure/lib/queries/users.ts`](../../src/shared/infrastructure/lib/queries/users.ts)
- [`src/shared/infrastructure/lib/queries/tenants.ts`](../../src/shared/infrastructure/lib/queries/tenants.ts)
- [`apps/web/src/shared/infrastructure/lib/api-client.ts`](../../apps/web/src/shared/infrastructure/lib/api-client.ts)
