# Sign up

**Status:** implemented  
**Group:** auth  
**Use case:** [UC-AUTH-002](../../use-cases/auth/UC-AUTH-002-sign-up.md)

## Purpose

Create a new account with name, email, and password. Public registration is enabled.

## Code

| Layer | Path |
| --- | --- |
| Page / route | [`apps/web/src/features/auth/presentation/pages/signup.tsx`](../../../apps/web/src/features/auth/presentation/pages/signup.tsx) and root [`src/features/auth/presentation/pages/signup.tsx`](../../../src/features/auth/presentation/pages/signup.tsx) |
| Confirm password field | [`apps/web/src/features/auth/presentation/ui/confirm-password-field.tsx`](../../../apps/web/src/features/auth/presentation/ui/confirm-password-field.tsx) |
| Client | [`apps/web/src/shared/infrastructure/lib/auth-client.ts`](../../../apps/web/src/shared/infrastructure/lib/auth-client.ts) (`signUp.email`) |
| Schema | [`src/shared/types/auth.ts`](../../../src/shared/types/auth.ts) (`SignUpSchema`; `SignUpWithConfirmSchema` exists and is unused) |
| Verification email | [`src/server/auth/better-auth.ts`](../../../src/server/auth/better-auth.ts) |
| Tests | [`apps/web/tests/routes/auth/signup.test.tsx`](../../../apps/web/tests/routes/auth/signup.test.tsx) |

## Behavior

- Route: `/auth/signup`
- UI extends `SignUpSchema` with `confirmPassword`
- On success the page shows a verification notice instead of logging the user in
- Better Auth sends a verification email (`sendOnSignUp: true`)
- New users get global role `user` and are **not** attached to a tenant
- Root Start signup posts to `/api/auth` on port 3000

## Gaps

- No invite-only mode
- No first-admin bootstrap
- Welcome email template is unused
