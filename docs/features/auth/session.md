# Session

**Status:** implemented on the web; unused on most API routes  
**Group:** auth  
**Use case:** [UC-AUTH-005](../../use-cases/auth/UC-AUTH-005-session.md)

## Purpose

Keep the signed-in user identified across requests with a cookie-backed Better Auth session.

## Code

| Layer | Path |
| --- | --- |
| Server session config | [`src/server/auth/better-auth.ts`](../../../src/server/auth/better-auth.ts) (`expiresIn` 7 days, `updateAge` 1 day) |
| Session table | [`src/server/db/schema.ts`](../../../src/server/db/schema.ts) (`session`) |
| Web client | [`apps/web/src/shared/infrastructure/lib/auth-client.ts`](../../../apps/web/src/shared/infrastructure/lib/auth-client.ts) (`useSession`) |
| App guard | [`apps/web/src/features/app/presentation/layout.tsx`](../../../apps/web/src/features/app/presentation/layout.tsx) and root [`src/features/app/presentation/layout.tsx`](../../../src/features/app/presentation/layout.tsx) |
| Auth guard | [`apps/web/src/features/auth/presentation/layout.tsx`](../../../apps/web/src/features/auth/presentation/layout.tsx) and root [`src/features/auth/presentation/layout.tsx`](../../../src/features/auth/presentation/layout.tsx) |
| Public header | [`apps/web/src/features/public/presentation/ui/public-layout.tsx`](../../../apps/web/src/features/public/presentation/ui/public-layout.tsx) |
| API middleware (unused) | [`apps/api/src/shared/infrastructure/http/middleware/auth.ts`](../../../apps/api/src/shared/infrastructure/http/middleware/auth.ts) |
| Session type | [`src/server/env.ts`](../../../src/server/env.ts), [`src/shared/types/auth.ts`](../../../src/shared/types/auth.ts) |

## Behavior

- `GET /auth/session` (Better Auth) returns the current user + session when the cookie is valid
- App loader forwards SSR request headers so the cookie is visible on the server
- Auth loader calls `getSession()` without forwarding SSR cookies
- Public layout uses `useSession` to swap Sign in / Sign up for “Go to Dashboard”

## Gaps

- Business APIs do not load or require the session
- `apps/web` `appLoader` still logs the session object; the root copy drops that log
- KV key `session:{tokenHash}` is defined and unused
