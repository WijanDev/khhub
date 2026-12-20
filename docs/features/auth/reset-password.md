# Reset password

**Status:** implemented  
**Group:** auth  
**Use case:** [UC-AUTH-004](../../use-cases/auth/UC-AUTH-004-reset-password.md)

## Purpose

Set a new password from a reset token delivered by email.

## Code

| Layer | Path |
| --- | --- |
| Page | [`apps/web/src/features/auth/presentation/pages/reset-password.tsx`](../../../apps/web/src/features/auth/presentation/pages/reset-password.tsx) and root [`src/features/auth/presentation/pages/reset-password.tsx`](../../../src/features/auth/presentation/pages/reset-password.tsx) |
| Client | [`apps/web/src/shared/infrastructure/lib/auth-client.ts`](../../../apps/web/src/shared/infrastructure/lib/auth-client.ts) (`resetPassword`) |
| Shared schemas | [`src/shared/types/auth.ts`](../../../src/shared/types/auth.ts) (`ResetPasswordSchema`, `ResetPasswordWithConfirmSchema` — page uses local Zod) |
| Tests | [`apps/web/tests/routes/auth/reset-password.test.tsx`](../../../apps/web/tests/routes/auth/reset-password.test.tsx) |

## Behavior

- Route: `/auth/reset-password?token=...`
- Missing token is handled as an invalid/expired link
- New password must be 8–128 characters and match confirmation
- Submit calls `resetPassword({ newPassword, token })`
- Start reset links use the Start `WEB_APP_URL` (`http://localhost:3000` locally)

## Gaps

- Shared reset schemas are unused
- Settings “change password” is a separate unfinished UI ([`settings.md`](../app/settings.md))
