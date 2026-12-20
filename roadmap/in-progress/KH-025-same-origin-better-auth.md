# KH-025 — Mount Better Auth as a same-origin server route

- **Status:** in-progress
- **Priority:** P0
- **Area:** auth
- **Parent:** KH-020
- **Depends on:** KH-023, KH-024
- **Plan:** [roadmap/plans/KH-025.md](../plans/KH-025.md)
- **Process:** [unify-tanstack-start.md](../unify-tanstack-start.md) phase 5
- **Use cases:** UC-AUTH-001, UC-AUTH-002, UC-AUTH-003, UC-AUTH-004, UC-AUTH-005, UC-AUTH-006, UC-APP-001, UC-PLAT-001 (status note only)

## Problem

Better Auth is mounted on the Hono API at `/auth` ([`apps/api/src/features/auth/presentation/router.ts`](../../apps/api/src/features/auth/presentation/router.ts)). The root Start UI still calls that API origin.

## Outcome

- Start server route forwards `auth.handler(request)` at `/api/auth/$`
- Root auth client uses same-origin `basePath: '/api/auth'`
- Sign-up, verify, sign-in, reset, session, and sign-out work on port 3000 without CORS
- KH-003 secret/origin rules apply on the Start Worker
- `apps/web` and `apps/api` keep running with Hono `/auth`

## References

- [`src/shared/infrastructure/lib/auth-client.ts`](../../src/shared/infrastructure/lib/auth-client.ts)
- [`src/server/auth/better-auth.ts`](../../src/server/auth/better-auth.ts)
- [`apps/web/src/shared/infrastructure/lib/auth-client.ts`](../../apps/web/src/shared/infrastructure/lib/auth-client.ts)
- [KH-003](../backlog/KH-003-production-auth-config.md)
