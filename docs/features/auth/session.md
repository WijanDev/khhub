# Session

**Status:** implemented on the web; unused on Hono business routes; required by root Start users, tenants, cache functions, and storage routes  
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

- `apps/web` reads `GET /auth/session` on the API origin. The root Start app reads `GET /api/auth/get-session` on the same origin
- App loader forwards SSR request headers so the cookie is visible on the server
- Root auth loader forwards SSR cookies. `apps/web` auth loader still calls `getSession()` without those headers
- Public layout uses `useSession` to swap Sign in / Sign up for “Go to Dashboard”
- Root Start session cookies stay first-party on port 3000 and are not sent to port 8787
- Root Start storage routes under `/api/storage` require that session and reject banned users. Tenant files require admin. Avatar writes require the owner or an admin. Membership is not consulted. Hono `/storage` stays open

## Gaps

- Hono business routes do not load or require the session. Root Start server functions for users, tenants, connections, and cache purge do. Root Start storage routes do as well
- `apps/web` `appLoader` still logs the session object; the root copy drops that log
- KV key `session:{tokenHash}` is defined and unused
