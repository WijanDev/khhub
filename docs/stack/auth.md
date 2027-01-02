# Auth stack

## Tools

| Side | Library                                    | How it is used                                                                                              |
| ---- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| API  | `better-auth` `^1.7.32`                    | Email/password, email verification, password reset, sessions, admin plugin, Google and Apple social linking |
| API  | `better-auth/adapters/drizzle`             | Persists to D1 via Drizzle tables `user`, `session`, `account`, `verification`                              |
| Web  | `better-auth/react`                        | `createAuthClient`, `useSession`, sign-in/up helpers                                                        |
| Web  | `better-auth/client/plugins` `adminClient` | Registered; no admin UI calls it yet                                                                        |

## API configuration

Source: [`src/server/auth/better-auth.ts`](../../src/server/auth/better-auth.ts).

- Drizzle adapter, SQLite provider, explicit table mapping. Better Auth 1.7 validates that `account.idToken` exists
- The Start Worker uses `basePath: '/api/auth'`
- Email + password enabled
- Google social provider enabled when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set
- Apple social provider enabled when `APPLE_CLIENT_ID` and `APPLE_CLIENT_SECRET` are set
- Google and Apple `disableSignUp: true` and `requireEmailVerification: true`
- Account linking enabled, implicit linking disabled, different emails allowed on explicit link
- `requireEmailVerification: true`
- Password length 8–128
- Session lifetime 7 days, refresh daily
- Admin plugin enabled (`role`, ban fields on `user`)
- `disableOriginCheck` when `ENVIRONMENT !== 'production'`
- Better Auth `baseURL` is the Start origin (`WEB_APP_URL`, local `http://localhost:3000`). `trustedOrigins` includes that Start origin. When Apple is configured, `trustedOrigins` also includes `https://appleid.apple.com`
- Session cookies are first-party: `HttpOnly`, `SameSite=Lax`, path `/`, and `Secure` in production. Cross-subdomain cookies stay off
- Verification and reset emails go through the email feature; links use `WEB_APP_URL`
- `user.language` is a Better Auth additional field. A signed-in `updateUser` can persist `es`, `en`, or `ca`

A new Better Auth instance is created per request. Start `getStartAuth()` requires a strong `AUTH_SECRET` in local and production: at least 32 characters, and not a documented placeholder.

HTTP mount:

- Start: [`src/routes/api/auth/$.ts`](../../src/routes/api/auth/$.ts) forwards `auth.handler` for GET and POST at `/api/auth/$`

## Web configuration

Start source: [`src/shared/infrastructure/lib/auth-client.ts`](../../src/shared/infrastructure/lib/auth-client.ts).

- `baseURL` = Start origin (`window.location.origin`, SSR `http://localhost:3000`)
- `basePath: '/api/auth'`
- Session cookies are first-party on port 3000

Route guards:

- `/app/*`: [`src/features/app/presentation/layout.tsx`](../../src/features/app/presentation/layout.tsx) redirects anonymous users to `/auth/signin`
- `/auth/*`: [`src/features/auth/presentation/layout.tsx`](../../src/features/auth/presentation/layout.tsx) redirects signed-in users to `/app/dashboard`, including `/auth/invite`
- Both loaders read the session through [`src/functions/session.ts`](../../src/functions/session.ts), which calls Better Auth `api.getSession` with the request headers

## Session model

Better Auth stores sessions in D1 (`session.token`) and identifies the browser with a cookie. The Start app never stores JWTs and uses first-party cookies on the same origin.

The Start Worker is same-origin. Hono is gone, so there is no CORS allowlist. Better Auth `trustedOrigins` lists the Start origin. When Apple is configured, it also lists `https://appleid.apple.com`. Parked production hosts `khhub.app` and `www.khhub.app` are not configured as a live deploy path. See [../architecture/auth.md](../architecture/auth.md).

## What auth does not do yet

- Start users, tenants, connections, and cache purge reject missing sessions, banned users, and non-admin roles
- Invitation create requires a signed-in, non-banned admin or coordinator. Invitation context requires a signed-in, non-banned session. Preview and accept use a valid invitation token
- Start storage routes under `/api/storage` require a session and reject banned users. Tenant files require membership of that congregation, or a global admin. Avatar writes require the owner or an admin. Current-tenant resolution consults membership
- Public signup is disabled (`disableSignUp: true`). New accounts come from invitation acceptance
- Google and Apple signup are disabled separately. Social sign-in does not create accounts and does not auto-link
- No first-admin seed remains after migration `0003`. Local `npm run bootstrap:admin` creates the first admin
- Invitation acceptance creates `role: user` and cannot self-promote to global admin
- Signed-in settings can update the profile name, change the password, and delete the current account through Better Auth. Self-delete is blocked for the current coordinator and the last global admin
