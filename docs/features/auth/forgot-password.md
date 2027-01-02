# Forgot password

**Status:** implemented  
**Group:** auth  
**Use case:** [UC-AUTH-004](../../use-cases/auth/UC-AUTH-004-reset-password.md)

## Purpose

Let a user request a password-reset email.

## Code

| Layer          | Path                                                                                                                             |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Page           | [`src/features/auth/presentation/pages/forgot-password.tsx`](../../../src/features/auth/presentation/pages/forgot-password.tsx)  |
| Client         | [`src/shared/infrastructure/lib/auth-client.ts`](../../../src/shared/infrastructure/lib/auth-client.ts) (`requestPasswordReset`) |
| Shared schema  | [`src/shared/types/auth.ts`](../../../src/shared/types/auth.ts) (`ForgotPasswordSchema` — page uses a local `z.email` instead)   |
| Server handler | [`src/server/auth/better-auth.ts`](../../../src/server/auth/better-auth.ts) (`sendResetPassword`)                                |
| Template       | [`src/server/email/application/templates.ts`](../../../src/server/email/application/templates.ts) (`passwordReset`)              |
| Tests          | [`tests/routes/pages.test.tsx`](../../../tests/routes/pages.test.tsx)                                                            |

## Behavior

- Route: `/auth/forgot-password`
- The page uses the shared light paper auth card
- User submits an email
- Better Auth sends a reset link to `{WEB_APP_URL}/auth/reset-password?token=...`
- Reset links use the Start `WEB_APP_URL` (`http://localhost:3000` locally)
- UI shows a success state after the request (it does not reveal whether the email exists)
- Reset mail uses the recipient's saved language, with Spanish when none is saved
- A signed-in visitor who opens `/auth/forgot-password` is redirected to `/app/dashboard`

## Gaps

- Page does not reuse `ForgotPasswordSchema` from `src/shared`
- Reset email copy says the link expires in 1 hour; actual expiry is Better Auth’s default unless configured otherwise
