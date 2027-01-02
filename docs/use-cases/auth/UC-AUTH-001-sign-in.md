# UC-AUTH-001 — Sign in with email and password

- **Status:** partial
- **Area:** auth
- **Tickets:** KH-36, KH-9
- **Feature docs:** [docs/features/auth/sign-in.md](../../features/auth/sign-in.md)

## Actor and goal

A registered user signs in and reaches `/app/dashboard`.

## Preconditions

- Account exists
- Email is verified
- User is not banned

## Main flow

1. User opens `/auth/signin`
2. User submits email and password
3. Better Auth creates a session cookie
4. App redirects to `/app/dashboard`

## Failure flows

- Invalid credentials → error on the form
- Unverified email → verification card, no session
- Already signed in → listed auth pages redirect to `/app/dashboard`, including `/auth/invite`

## Authorization

- Anonymous: can open the form
- Signed-in user: redirected away from `/auth/signin`, `/auth/signup`, `/auth/invite`, `/auth/forgot-password`, `/auth/reset-password`, and `/auth/verify-email`
- Google sign-in control: icon-only, accessible name `auth.signIn.google`, matching the Settings Google control

## Acceptance tests

- [x] Form render and validation — `tests/routes/pages.test.tsx`
- [ ] Unverified email path covered as a dedicated acceptance test
- [x] Same-origin session on the root Start app — `tests/auth/same-origin-better-auth.test.ts` and the evidence on [PR 37](https://github.com/WijanDev/khhub/pull/37)
- [x] Signed-in visitors leave every listed auth page — `tests/routes/guards.test.ts` and `tests/browser/kh-86-auth-redirect.browser.test.ts`
- [x] Icon-only Google sign-in control — `tests/routes/social-auth-ui.test.tsx`

## Code references

- [`src/features/auth/presentation/pages/signin.tsx`](../../../src/features/auth/presentation/pages/signin.tsx)
- [`src/server/auth/better-auth.ts`](../../../src/server/auth/better-auth.ts)
- [`src/routes/api/auth/$.ts`](../../../src/routes/api/auth/$.ts)
- [`src/shared/infrastructure/lib/auth-client.ts`](../../../src/shared/infrastructure/lib/auth-client.ts)

## Test references

- [`tests/routes/pages.test.tsx`](../../../tests/routes/pages.test.tsx)

Status note: the current path is the Start sign-in page and same-origin `/api/auth`. The old `apps/` paths are gone.
