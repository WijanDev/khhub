# UC-AUTH-005 — Keep a signed-in session

- **Status:** partial
- **Area:** auth
- **Tickets:** KH-101, KH-001, KH-025
- **Feature docs:** [docs/features/auth/session.md](../../features/auth/session.md)

## Actor and goal

A signed-in user stays authenticated across page loads until sign-out or expiry.

## Preconditions

- Successful sign-in created a session cookie

## Main flow

1. Browser stores the Better Auth session cookie
2. `/app` loader reads the session
3. Private pages render
4. Sign-out ([UC-AUTH-006](UC-AUTH-006-sign-out.md)) clears the session and returns to `/`

## Failure flows

- Missing or expired session on `/app` → redirect to `/auth/signin`
- Root Start users, tenants, connections, and cache server functions reject a missing session
- Root Start storage routes reject a missing session and a banned user. Tenant files require admin. Avatar writes require the owner or an admin. Membership is not consulted
- The same private operations on the current Hono API still succeed without a session. Hono `/storage` stays open

## Authorization

- Anonymous: public and auth pages only
- Signed-in: app shell
- Server data boundary must enforce the same rule (KH-001)

## Acceptance tests

- [x] App layout redirects anonymous users — `apps/web/tests/routes/app.test.tsx`
- [x] Root Start session cookies are first-party on the Start origin — `evidence/KH-025/`
- [x] Private server functions reject anonymous callers — `tests/functions/server-functions-users-tenants.test.ts`
- [x] Private Start storage routes reject anonymous and banned callers — `tests/storage/storage-server-routes.test.ts`

## Code references

- [`apps/web/src/features/app/presentation/layout.tsx`](../../../apps/web/src/features/app/presentation/layout.tsx)
- [`apps/web/src/shared/infrastructure/lib/auth-client.ts`](../../../apps/web/src/shared/infrastructure/lib/auth-client.ts)
- [`src/shared/infrastructure/lib/auth-client.ts`](../../../src/shared/infrastructure/lib/auth-client.ts)
- [`src/routes/api/auth/$.ts`](../../../src/routes/api/auth/$.ts)
- [`src/functions/admin.ts`](../../../src/functions/admin.ts)

## Test references

- [`apps/web/tests/routes/app.test.tsx`](../../../apps/web/tests/routes/app.test.tsx)
- [`tests/functions/server-functions-users-tenants.test.ts`](../../../tests/functions/server-functions-users-tenants.test.ts)
