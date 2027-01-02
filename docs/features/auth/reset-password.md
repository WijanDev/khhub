# Reset password

**Status:** implemented  
**Group:** auth  
**Use case:** [UC-AUTH-004](../../use-cases/auth/UC-AUTH-004-reset-password.md)

## Purpose

Set a new password from a reset token delivered by email.

## Code

| Layer | Path |
| --- | --- |
| Page | [`src/features/auth/presentation/pages/reset-password.tsx`](../../../src/features/auth/presentation/pages/reset-password.tsx) |
| Client | [`src/shared/infrastructure/lib/auth-client.ts`](../../../src/shared/infrastructure/lib/auth-client.ts) (`resetPassword`) |
| Shared schemas | [`src/shared/types/auth.ts`](../../../src/shared/types/auth.ts) (`ResetPasswordSchema`, `ResetPasswordWithConfirmSchema` — page uses local Zod) |
| Tests | [`tests/routes/pages.test.tsx`](../../../tests/routes/pages.test.tsx) |

## Behavior

- Route: `/auth/reset-password?token=...`
- The page uses the shared light paper auth card
- Missing token is handled as an invalid/expired link
- New password must be 8–128 characters and match confirmation
- Submit calls `resetPassword({ newPassword, token })`
- Reset links use the Start `WEB_APP_URL` (`http://localhost:3000` locally)
- A signed-in visitor who opens `/auth/reset-password` is redirected to `/app/dashboard`

## Gaps

- Shared reset schemas are unused
- Settings “change password” is a separate signed-in flow ([`settings.md`](../app/settings.md))
