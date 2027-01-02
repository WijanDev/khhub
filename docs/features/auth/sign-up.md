# Sign up

**Status:** closed; invite-only  
**Group:** auth  
**Use case:** [UC-AUTH-002](../../use-cases/auth/UC-AUTH-002-sign-up.md)

## Purpose

Public registration is closed. `/auth/signup` tells a visitor that KH Hub is invite-only. New accounts come from an accepted invitation. The first admin still comes from local bootstrap.

## Code

| Layer | Path |
| --- | --- |
| Page / route | [`src/features/auth/presentation/pages/signup.tsx`](../../../src/features/auth/presentation/pages/signup.tsx) |
| Better Auth | [`src/server/auth/better-auth.ts`](../../../src/server/auth/better-auth.ts) (`disableSignUp: true`) |
| Invitations | [invitations](./invitations.md) |
| Tests | [`tests/auth/invite-only-onboarding.test.ts`](../../../tests/auth/invite-only-onboarding.test.ts), [`tests/browser/invite-only.browser.test.ts`](../../../tests/browser/invite-only.browser.test.ts) |

## Behavior

- Route: `/auth/signup`
- The invite-only notice uses the same light paper auth card as sign-in
- The page does not collect name, email, or password
- Better Auth email sign-up is disabled, so `POST /api/auth/sign-up/email` does not create an account
- Google and Apple sign-up are also disabled. Email `disableSignUp` does not close social registration by itself
- Public home and header links send visitors to sign-in
- A signed-in visitor who opens `/auth/signup` is redirected to `/app/dashboard`
- First admin comes from [admin bootstrap](./admin-bootstrap.md)

## Gaps

- Welcome email template is unused
