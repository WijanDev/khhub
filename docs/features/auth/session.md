# Session

**Status:** implemented on the web; unused on most API routes  
**Group:** auth  
**Use case:** [UC-AUTH-005](../../use-cases/auth/UC-AUTH-005-session.md)

## Purpose

Keep the signed-in user identified across requests with a cookie-backed Better Auth session.

## Code

| Layer | Path |
| --- | --- |
| Server session config | [`apps/api/src/features/auth/infrastructure/better-auth.ts`](../../../apps/api/src/features/auth/infrastructure/better-auth.ts) (`expiresIn` 7 days, `updateAge` 1 day) |
| Session table | [`apps/api/src/shared/infrastructure/db/schema.ts`](../../../apps/api/src/shared/infrastructure/db/schema.ts) (`session`) |
| Web client | [`apps/web/src/shared/infrastructure/lib/auth-client.ts`](../../../apps/web/src/shared/infrastructure/lib/auth-client.ts) (`useSession`) |
| App guard | [`apps/web/src/features/app/presentation/layout.tsx`](../../../apps/web/src/features/app/presentation/layout.tsx) |
| Auth guard | [`apps/web/src/features/auth/presentation/layout.tsx`](../../../apps/web/src/features/auth/presentation/layout.tsx) |
| Public header | [`apps/web/src/features/public/presentation/ui/public-layout.tsx`](../../../apps/web/src/features/public/presentation/ui/public-layout.tsx) |
| API middleware (unused) | [`apps/api/src/shared/infrastructure/http/middleware/auth.ts`](../../../apps/api/src/shared/infrastructure/http/middleware/auth.ts) |
| Session type | [`apps/api/src/shared/domain/types.ts`](../../../apps/api/src/shared/domain/types.ts), [`packages/shared/src/types/auth.ts`](../../../packages/shared/src/types/auth.ts) |

## Behavior

- `GET /auth/session` (Better Auth) returns the current user + session when the cookie is valid
- App loader forwards SSR request headers so the cookie is visible on the server
- Auth loader calls `getSession()` without forwarding SSR cookies
- Public layout uses `useSession` to swap Sign in / Sign up for “Go to Dashboard”

## Gaps

- Business APIs do not load or require the session
- `appLoader` still logs the session object
- KV key `session:{tokenHash}` is defined and unused
