# Auth stack

## Tools

| Side | Library | How it is used |
| --- | --- | --- |
| API | `better-auth` `^1.4.10` | Email/password, email verification, password reset, sessions, admin plugin |
| API | `better-auth/adapters/drizzle` | Persists to D1 via Drizzle tables `user`, `session`, `account`, `verification` |
| Web | `better-auth/react` | `createAuthClient`, `useSession`, sign-in/up helpers |
| Web | `better-auth/client/plugins` `adminClient` | Registered; no admin UI calls it yet |

## API configuration

Source: [`src/server/auth/better-auth.ts`](../../src/server/auth/better-auth.ts).

- Drizzle adapter, SQLite provider, explicit table mapping
- Hono keeps `basePath: '/auth'`. The Start Worker uses `basePath: '/api/auth'`
- Email + password enabled
- `requireEmailVerification: true`
- Password length 8–128
- Session lifetime 7 days, refresh daily
- Admin plugin enabled (`role`, ban fields on `user`)
- `disableOriginCheck` when `ENVIRONMENT !== 'production'`
- Trusted origins on the Hono path: localhost 5173/5174/4173/3000 and `https://khhub-web.pages.dev`
- The Start Worker trusts the Start origin (`WEB_APP_URL`, local `http://localhost:3000`)
- Verification and reset emails go through the email feature; links use `WEB_APP_URL`

A new Better Auth instance is created per request. Hono `getAuth()` still falls back to `'development-secret-change-in-production'` when `AUTH_SECRET` is missing. Start `getStartAuth()` requires `AUTH_SECRET` in local and production.

HTTP mounts:

- Hono: [`apps/api/src/features/auth/presentation/router.ts`](../../apps/api/src/features/auth/presentation/router.ts) handles `ALL /auth/*`
- Start: [`src/routes/api/auth/$.ts`](../../src/routes/api/auth/$.ts) forwards `auth.handler` for GET and POST at `/api/auth/$`

## Web configuration

`apps/web` source: [`apps/web/src/shared/infrastructure/lib/auth-client.ts`](../../apps/web/src/shared/infrastructure/lib/auth-client.ts).

- `baseURL` = API origin
- `basePath: '/auth'`
- Cookies sent with Better Auth’s default credentialed fetch

Root Start source: [`src/shared/infrastructure/lib/auth-client.ts`](../../src/shared/infrastructure/lib/auth-client.ts).

- `baseURL` = Start origin (`window.location.origin`, SSR `http://localhost:3000`)
- `basePath: '/api/auth'`
- Session cookies are first-party on port 3000

Route guards:

- `/app/*`: [`apps/web/src/features/app/presentation/layout.tsx`](../../apps/web/src/features/app/presentation/layout.tsx) redirects anonymous users to `/auth/signin`
- `/auth/*`: [`apps/web/src/features/auth/presentation/layout.tsx`](../../apps/web/src/features/auth/presentation/layout.tsx) redirects signed-in users to `/app/dashboard`

## Session model

Better Auth stores sessions in D1 (`session.token`) and identifies the browser with a cookie. The web app never stores JWTs. `apps/web` still uses cross-origin cookies against the API, which require CORS `credentials: true` and matching origins. The root Start app uses first-party cookies on the same origin.

CORS allows `https://khhub.app` and `https://www.khhub.app`. Better Auth `trustedOrigins` currently does **not** include those two hosts. See [../architecture/auth.md](../architecture/auth.md).

## What auth does not do yet

- Hono business routes (`/users`, `/tenants`, `/storage`, `/cache`) do not call `requireAuth` or `requireAdmin`
- Root Start users, tenants, connections, and cache purge reject missing sessions, banned users, and non-admin roles
- Root Start storage routes under `/api/storage` require a session and reject banned users. Tenant files require admin. Avatar writes require the owner or an admin. Membership is not consulted. Hono `/storage` stays open
- Banned users are not rejected by Hono middleware
- Public signup is enabled; there is no invite-only bootstrap
- No first-admin seed remains after migration `0003`
