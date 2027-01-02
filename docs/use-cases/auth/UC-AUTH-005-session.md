# UC-AUTH-005 — Keep a signed-in session

- **Status:** partial
- **Area:** auth
- **Tickets:** KH-36, KH-15, KH-9
- **Feature docs:** [docs/features/auth/session.md](../../features/auth/session.md)

## Actor and goal

A signed-in user stays authenticated across page loads until sign-out or expiry.

## Preconditions

- Successful sign-in created a session cookie

## Main flow

1. Browser stores the Better Auth session cookie
2. `/app` loader reads the session through the Start server helper `getSessionFn`
3. Private pages render
4. Sign-out ([UC-AUTH-006](UC-AUTH-006-sign-out.md)) clears the session and returns to `/`

## Failure flows

- Missing or expired session on `/app` → redirect to `/auth/signin`
- Present session on a listed auth page → redirect to `/app/dashboard`
- Root Start users, tenants, connections, and cache server functions reject a missing session
- Invitation create and context reject a missing session
- Root Start storage routes reject a missing session and a banned user. Tenant files require membership of that congregation, or a global admin. Avatar writes require the owner or an admin
- Private Start server functions and storage routes reject a missing session

## Authorization

- Anonymous: public and auth pages only
- Signed-in: app shell. Auth pages redirect to the dashboard
- Auth and app loaders read the session on the server. Private data still needs its own server check

## Acceptance tests

- [x] App layout redirects anonymous users — `tests/routes/guards.test.ts`
- [x] Root Start session cookies are first-party on the Start origin (`HttpOnly`, `SameSite=Lax`) — `tests/auth/production-auth-secret.test.ts`
- [x] Private server functions reject anonymous callers — `tests/functions/server-functions-users-tenants.test.ts`
- [x] Private Start storage routes reject anonymous and banned callers — `tests/storage/storage-server-routes.test.ts`
- [x] Live Start server functions and storage routes reject requests without cookies — `tests/browser/kh-15-server-boundary.browser.test.ts`

## Code references

- [`src/features/app/presentation/layout.tsx`](../../../src/features/app/presentation/layout.tsx)
- [`src/features/auth/presentation/layout.tsx`](../../../src/features/auth/presentation/layout.tsx)
- [`src/functions/session.ts`](../../../src/functions/session.ts)
- [`src/functions/session.server.ts`](../../../src/functions/session.server.ts)
- [`src/shared/infrastructure/lib/auth-client.ts`](../../../src/shared/infrastructure/lib/auth-client.ts)
- [`src/routes/api/auth/$.ts`](../../../src/routes/api/auth/$.ts)
- [`src/functions/admin.ts`](../../../src/functions/admin.ts)

## Test references

- [`tests/routes/guards.test.ts`](../../../tests/routes/guards.test.ts)
- [`tests/functions/server-functions-users-tenants.test.ts`](../../../tests/functions/server-functions-users-tenants.test.ts)
- [`tests/functions/kh-15-start-server-boundary.test.ts`](../../../tests/functions/kh-15-start-server-boundary.test.ts)
- [`tests/browser/kh-15-server-boundary.browser.test.ts`](../../../tests/browser/kh-15-server-boundary.browser.test.ts)

Status note: the current path is the Start session and same-origin `/api/auth`. The old `apps/` paths are gone.
