# Authentication and authorization architecture

## Intended model

- Browser users authenticate with email and password
- The API issues a Better Auth session cookie
- Email must be verified before password sign-in succeeds
- Global role is `user` or `admin` (Better Auth admin plugin)
- Tenant role is `owner` / `admin` / `member` / `viewer` on `user_tenants`
- The web app hides `/app` from anonymous visitors

## Actual request path

```
`apps/web` sign-in form
  → authClient.signIn.email
  → POST {API}/auth/sign-in/email
  → Better Auth checks account password + emailVerified
  → Set-Cookie session
  → later requests send the cookie (credentials: include)

Root Start sign-in form
  → authClient.signIn.email
  → POST /api/auth/sign-in/email on the same origin
  → Better Auth writes a first-party session cookie
```

Password reset and verification emails contain links back to the web app (`WEB_APP_URL` + token query).

## Web guards

| Guard | File | Behavior |
| --- | --- | --- |
| App | [`apps/web` layout](../../apps/web/src/features/app/presentation/layout.tsx) and root [`src/features/app/presentation/layout.tsx`](../../src/features/app/presentation/layout.tsx) | No session → redirect sign-in |
| Auth pages | [`apps/web` layout](../../apps/web/src/features/auth/presentation/layout.tsx) | Session present → redirect dashboard. `apps/web` still skips SSR cookie forwarding |
| Auth pages | root [`src/features/auth/presentation/layout.tsx`](../../src/features/auth/presentation/layout.tsx) | Session present → redirect dashboard. The root loader forwards SSR cookies |

These guards are **UI-only**. They do not protect the Hono JSON API. Root Start server functions and Start storage routes load the session themselves.

## API guards (implemented, unused)

[`apps/api/src/shared/infrastructure/http/middleware/auth.ts`](../../apps/api/src/shared/infrastructure/http/middleware/auth.ts):

| Middleware | Behavior |
| --- | --- |
| `authMiddleware` | Attach session if present; always continue |
| `requireAuth` | 401 if no session |
| `requireAdmin` | 401 if no session; 403 if role is not `admin` |

None of the users, tenants, storage, or cache routers call these middlewares. A grep of `apps/api/src` finds them only in `auth.ts`.

Hono business routes still skip those checks. Root Start server functions reject missing sessions, banned users, and non-admin roles. Root Start storage routes reject missing sessions and banned users. Tenant files require admin. Avatar writes require the owner or an admin. Avatar reads allow any signed-in non-banned user. Tenant membership is not checked. Hono `/storage` stays open. `X-Tenant-ID` is unused.

## Origins and cookies

API CORS ([`index.ts`](../../apps/api/src/index.ts)) allows credentials from local Vite ports including `http://localhost:3000`, Pages, and `khhub.app` / `www.khhub.app`.

Better Auth `trustedOrigins` on the Hono path lists local ports including `http://localhost:3000` and Pages only. Production apex domains can pass CORS and still fail Better Auth origin checks. API `WEB_APP_URL` stays `http://localhost:5173`.

The Start Worker trusts the Start origin and sets `WEB_APP_URL` to `http://localhost:3000`. Start `getStartAuth()` refuses a missing `AUTH_SECRET`. Hono `getAuth()` still uses a development fallback when `AUTH_SECRET` is missing.

## Account lifecycle

| Step | Implementation |
| --- | --- |
| Register | Public `/auth/signup` |
| Verify email | Token link → `/auth/verify-email` |
| Sign in | Blocked until verified |
| Reset password | Email link → `/auth/reset-password?token=` |
| Bootstrap admin | No remaining seed; signup creates `role: user` |
| Ban / impersonate | Schema and admin plugin exist; no UI. Root Start server functions and Start storage routes reject banned users. Hono business routes stay unprotected. Impersonate has no route |

## Authorization matrix (today)

| Action | Web | API |
| --- | --- | --- |
| Open `/app` | Session required | n/a |
| List/update/delete users | Any signed-in UI user | Hono: anyone. Root Start: admin session |
| Promote `role` to `admin` or ban | No UI | Hono `PUT /users/:id` with no auth. Root Start requires admin |
| Tenant CRUD and connection strings | List UI for signed-in users | Hono: anyone. Root Start: admin; responses omit `connectionString` |
| Storage read/write | No UI | Hono `/storage`: anyone with a key or tenant id. Root Start: session required; banned users rejected; tenant files require admin; avatar writes require the owner or an admin; membership is not consulted |
| Cache purge | Users page button | Hono: anyone. Root Start: admin session |

Closing this matrix is the highest-priority architecture fix. See [security.md](./security.md).
