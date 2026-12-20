# KH-026 — Replace users, tenants, and cache JSON APIs with server functions

- **Status:** backlog
- **Priority:** P0
- **Area:** server, security
- **Parent:** KH-020
- **Depends on:** KH-023, KH-025
- **Process:** [unify-tanstack-start.md](../unify-tanstack-start.md) phase 6

## Problem

Users, tenants, connections, and cache purge are Hono JSON routes with no auth ([`users/presentation/router.ts`](../../apps/api/src/features/users/presentation/router.ts), [`tenants/presentation/router.ts`](../../apps/api/src/features/tenants/presentation/router.ts), [`cache/presentation/router.ts`](../../apps/api/src/features/cache/presentation/router.ts)).

## Outcome

- Those operations are `createServerFn` handlers calling existing use cases
- Start auth middleware requires a session, rejects banned users, and enforces admin where needed (KH-001)
- Connection strings are omitted or encrypted (KH-002)
- Anonymous calls fail

## References

- [KH-001](./KH-001-enforce-api-auth.md)
- [KH-002](./KH-002-protect-secrets-and-storage.md)
- [docs/architecture/api.md](../../docs/architecture/api.md)
