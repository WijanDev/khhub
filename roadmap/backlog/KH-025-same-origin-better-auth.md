# KH-025 — Mount Better Auth as a same-origin server route

- **Status:** backlog
- **Priority:** P0
- **Area:** auth
- **Parent:** KH-020
- **Depends on:** KH-023, KH-024
- **Process:** [unify-tanstack-start.md](../unify-tanstack-start.md) phase 5

## Problem

Better Auth is mounted on the Hono API at `/auth` ([`apps/api/src/features/auth/presentation/router.ts`](../../apps/api/src/features/auth/presentation/router.ts)). The web client calls a different origin.

## Outcome

- Start server route forwards `auth.handler(request)`
- Auth client uses same-origin `baseURL` and the new `basePath`
- Sign-up, verify, sign-in, reset, session, and sign-out work without CORS
- KH-003 secret/origin rules apply on the unified Worker

## References

- [`apps/web/src/shared/infrastructure/lib/auth-client.ts`](../../apps/web/src/shared/infrastructure/lib/auth-client.ts)
- [`apps/api/src/features/auth/infrastructure/better-auth.ts`](../../apps/api/src/features/auth/infrastructure/better-auth.ts)
- [KH-003](./KH-003-production-auth-config.md)
