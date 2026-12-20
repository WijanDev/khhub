# UC-AUTH-001 — Sign in with email and password

- **Status:** partial
- **Area:** auth
- **Tickets:** KH-101, KH-025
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
- Already signed in → `/auth/*` redirects to the dashboard

## Authorization

- Anonymous: can open the form
- Signed-in user: redirected away from auth pages

## Acceptance tests

- [x] Form render and validation — `apps/web/tests/routes/auth/signin.test.tsx`
- [ ] Unverified email path covered as a dedicated acceptance test
- [x] Same-origin session on the root Start app — `tests/auth/same-origin-better-auth.test.ts` and `evidence/KH-025/`

## Code references

- [`apps/web/src/features/auth/presentation/pages/signin.tsx`](../../../apps/web/src/features/auth/presentation/pages/signin.tsx)
- [`src/server/auth/better-auth.ts`](../../../src/server/auth/better-auth.ts)
- [`src/routes/api/auth/$.ts`](../../../src/routes/api/auth/$.ts)
- [`src/shared/infrastructure/lib/auth-client.ts`](../../../src/shared/infrastructure/lib/auth-client.ts)

## Test references

- [`apps/web/tests/routes/auth/signin.test.tsx`](../../../apps/web/tests/routes/auth/signin.test.tsx)
