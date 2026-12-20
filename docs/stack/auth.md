# Auth stack

## Tools

| Side | Library | How it is used |
| --- | --- | --- |
| API | `better-auth` `^1.4.10` | Email/password, email verification, password reset, sessions, admin plugin |
| API | `better-auth/adapters/drizzle` | Persists to D1 via Drizzle tables `user`, `session`, `account`, `verification` |
| Web | `better-auth/react` | `createAuthClient`, `useSession`, sign-in/up helpers |
| Web | `better-auth/client/plugins` `adminClient` | Registered; no admin UI calls it yet |

## API configuration

Source: [`apps/api/src/features/auth/infrastructure/better-auth.ts`](../../apps/api/src/features/auth/infrastructure/better-auth.ts).

- Drizzle adapter, SQLite provider, explicit table mapping
- `basePath: '/auth'` (not Better Auth’s default `/api/auth`)
- Email + password enabled
- `requireEmailVerification: true`
- Password length 8–128
- Session lifetime 7 days, refresh daily
- Admin plugin enabled (`role`, ban fields on `user`)
- `disableOriginCheck` when `ENVIRONMENT !== 'production'`
- Trusted origins: localhost 5173/5174/4173 and `https://khhub-web.pages.dev`
- Verification and reset emails go through the email feature; links use `WEB_APP_URL`

A new Better Auth instance is created per request in `getAuth()`. If `AUTH_SECRET` is missing, the code falls back to `'development-secret-change-in-production'`.

HTTP mount: [`apps/api/src/features/auth/presentation/router.ts`](../../apps/api/src/features/auth/presentation/router.ts) handles `ALL /auth/*`.

## Web configuration

Source: [`apps/web/src/shared/infrastructure/lib/auth-client.ts`](../../apps/web/src/shared/infrastructure/lib/auth-client.ts).

- `baseURL` = API origin
- `basePath: '/auth'`
- Cookies sent with Better Auth’s default credentialed fetch

Route guards:

- `/app/*`: [`apps/web/src/features/app/presentation/layout.tsx`](../../apps/web/src/features/app/presentation/layout.tsx) redirects anonymous users to `/auth/signin`
- `/auth/*`: [`apps/web/src/features/auth/presentation/layout.tsx`](../../apps/web/src/features/auth/presentation/layout.tsx) redirects signed-in users to `/app/dashboard`

## Session model

Better Auth stores sessions in D1 (`session.token`) and identifies the browser with a cookie. The web app never stores JWTs. Cross-origin cookies require API CORS `credentials: true` and matching origins.

CORS allows `https://khhub.app` and `https://www.khhub.app`. Better Auth `trustedOrigins` currently does **not** include those two hosts. See [../architecture/auth.md](../architecture/auth.md).

## What auth does not do yet

- Business routes (`/users`, `/tenants`, `/storage`, `/cache`) do not call `requireAuth` or `requireAdmin`
- Banned users are not rejected by middleware
- Public signup is enabled; there is no invite-only bootstrap
- No first-admin seed remains after migration `0003`
