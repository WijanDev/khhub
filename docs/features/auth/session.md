# Session

**Status:** implemented; required by Start users, tenants, cache functions, invitation create and context, and storage routes  
**Group:** auth  
**Use case:** [UC-AUTH-005](../../use-cases/auth/UC-AUTH-005-session.md)

## Purpose

Keep the signed-in user identified across requests with a cookie-backed Better Auth session.

## Code

| Layer | Path |
| --- | --- |
| Server session config | [`src/server/auth/better-auth.ts`](../../../src/server/auth/better-auth.ts) (`expiresIn` 7 days, `updateAge` 1 day) |
| Session table | [`src/server/db/schema.ts`](../../../src/server/db/schema.ts) (`session`) |
| Client | [`src/shared/infrastructure/lib/auth-client.ts`](../../../src/shared/infrastructure/lib/auth-client.ts) (`useSession`) |
| App guard | [`src/features/app/presentation/layout.tsx`](../../../src/features/app/presentation/layout.tsx) |
| Auth guard | [`src/features/auth/presentation/layout.tsx`](../../../src/features/auth/presentation/layout.tsx) |
| Server session helper | [`src/functions/session.ts`](../../../src/functions/session.ts), [`src/functions/session.server.ts`](../../../src/functions/session.server.ts) |
| Public header | [`src/features/public/presentation/ui/public-layout.tsx`](../../../src/features/public/presentation/ui/public-layout.tsx) |
| Session type | [`src/server/env.ts`](../../../src/server/env.ts), [`src/shared/types/auth.ts`](../../../src/shared/types/auth.ts) |

## Behavior

- The Start app reads the Better Auth session on the server through `getSessionFn`
- `getSessionFn` reads request headers with `getRequestHeaders()`, loads Worker env, and calls `getStartAuth().api.getSession({ headers })`
- App loader uses that helper. A missing session still redirects to `/auth/signin`
- Auth loader uses the same helper. A present session redirects every listed auth page to `/app/dashboard`
- Public layout uses `useSession` to swap Sign in for “Go to Dashboard”
- Session cookies stay first-party on port 3000 (`HttpOnly`, `SameSite=Lax`; `Secure` in production)
- Storage routes under `/api/storage` require that session and reject banned users. Tenant files require membership of that congregation, or a global admin. Avatar writes require the owner or an admin

## Gaps

- Server functions for users, tenants, connections, and cache purge load and require the session
- Invitation create and context load and require the session
- KV key `session:{tokenHash}` is defined and unused
