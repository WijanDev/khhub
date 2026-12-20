# Forgot password

**Status:** implemented  
**Group:** auth  
**Use case:** [UC-AUTH-004](../../use-cases/auth/UC-AUTH-004-reset-password.md)

## Purpose

Let a user request a password-reset email.

## Code

| Layer | Path |
| --- | --- |
| Page | [`apps/web/src/features/auth/presentation/pages/forgot-password.tsx`](../../../apps/web/src/features/auth/presentation/pages/forgot-password.tsx) |
| Client | [`apps/web/src/shared/infrastructure/lib/auth-client.ts`](../../../apps/web/src/shared/infrastructure/lib/auth-client.ts) (`requestPasswordReset`) |
| Shared schema | [`packages/shared/src/types/auth.ts`](../../../packages/shared/src/types/auth.ts) (`ForgotPasswordSchema` — page uses a local `z.email` instead) |
| Server handler | [`apps/api/src/features/auth/infrastructure/better-auth.ts`](../../../apps/api/src/features/auth/infrastructure/better-auth.ts) (`sendResetPassword`) |
| Template | [`apps/api/src/features/email/application/templates.ts`](../../../apps/api/src/features/email/application/templates.ts) (`passwordReset`) |
| Tests | [`apps/web/tests/routes/auth/forgot-password.test.tsx`](../../../apps/web/tests/routes/auth/forgot-password.test.tsx) |

## Behavior

- Route: `/auth/forgot-password`
- User submits an email
- Better Auth sends a reset link to `{WEB_APP_URL}/auth/reset-password?token=...`
- UI shows a success state after the request (it does not reveal whether the email exists)

## Gaps

- Page does not reuse `ForgotPasswordSchema` from `@khhub/shared`
- Reset email copy says the link expires in 1 hour; actual expiry is Better Auth’s default unless configured otherwise
