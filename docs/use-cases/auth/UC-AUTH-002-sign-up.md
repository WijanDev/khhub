# UC-AUTH-002 — Register a new account

- **Status:** deprecated
- **Area:** auth
- **Feature docs:** [docs/features/auth/sign-up.md](../../features/auth/sign-up.md)

## Actor and goal

A visitor cannot create an account through public signup. KH Hub is invite-only.

## Preconditions

- Public signup is closed

## Main flow

1. Visitor opens `/auth/signup`
2. The page explains that an invitation is required
3. Visitor uses sign-in or an invitation link

## Failure flows

- Better Auth email sign-up → rejected; no account is created

## Authorization

- Anonymous: public signup is closed
- Signed-in visitor: `/auth/signup` redirects to `/app/dashboard`
- Invited person: see [UC-AUTH-008](./UC-AUTH-008-invite-only-onboarding.md)

## Acceptance tests

- [x] Public signup page shows invite-only copy
- [x] Better Auth email sign-up is disabled

## Code references

- [`src/features/auth/presentation/pages/signup.tsx`](../../../src/features/auth/presentation/pages/signup.tsx)
- [`src/server/auth/better-auth.ts`](../../../src/server/auth/better-auth.ts)

## Test references

- [`tests/auth/invite-only-onboarding.test.ts`](../../../tests/auth/invite-only-onboarding.test.ts)
- [`tests/browser/invite-only.browser.test.ts`](../../../tests/browser/invite-only.browser.test.ts)
