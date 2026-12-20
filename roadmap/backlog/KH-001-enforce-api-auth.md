# KH-001 — Enforce authentication and admin checks on the Start server boundary

- **Status:** backlog
- **Priority:** P0
- **Area:** security, server
- **Lands during:** KH-025, KH-026, KH-027
- **Process:** [unify-tanstack-start.md](../unify-tanstack-start.md)

## Problem

Private data is reachable without a session. Today that is the open Hono API (`/users`, `/tenants`, `/storage`, `/cache`). After unification the same risk exists on server functions and server routes if they skip middleware.

Do **not** mount the unused Hono middleware in [`apps/api/src/shared/infrastructure/http/middleware/auth.ts`](../../apps/api/src/shared/infrastructure/http/middleware/auth.ts). That API is being removed.

## Outcome

- Every private server function and server route requires a Better Auth session
- Admin operations require `role === 'admin'`
- Banned users are rejected
- Tests call the handlers without cookies and assert failure
- Route `beforeLoad` remains UX only

## References

- [docs/architecture/auth.md](../../docs/architecture/auth.md)
- [docs/architecture/security.md](../../docs/architecture/security.md)
- [KH-026](./KH-026-server-functions-users-tenants.md)
- [KH-027](./KH-027-storage-server-routes.md)
