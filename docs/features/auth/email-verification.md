# Email verification

**Status:** implemented  
**Group:** auth  
**Use case:** [UC-AUTH-003](../../use-cases/auth/UC-AUTH-003-verify-email.md)

## Purpose

Confirm ownership of the signup email before password sign-in is allowed.

## Code

| Layer | Path |
| --- | --- |
| Verify page | [`apps/web/src/features/auth/presentation/pages/verify-email.tsx`](../../../apps/web/src/features/auth/presentation/pages/verify-email.tsx) |
| Resend card | [`apps/web/src/shared/infrastructure/ui/email-verification-card.tsx`](../../../apps/web/src/shared/infrastructure/ui/email-verification-card.tsx) |
| Client helpers | [`apps/web/src/shared/infrastructure/lib/auth-client.ts`](../../../apps/web/src/shared/infrastructure/lib/auth-client.ts) (`verifyEmail`, `sendVerificationEmail`) |
| Server | [`apps/api/src/features/auth/infrastructure/better-auth.ts`](../../../apps/api/src/features/auth/infrastructure/better-auth.ts) (`emailVerification`, `requireEmailVerification`) |
| Template | [`apps/api/src/features/email/application/templates.ts`](../../../apps/api/src/features/email/application/templates.ts) (`emailVerification`) |
| Tokens table | [`apps/api/src/shared/infrastructure/db/schema.ts`](../../../apps/api/src/shared/infrastructure/db/schema.ts) (`verification`) |
| Tests | [`apps/web/tests/routes/auth/verify-email.test.tsx`](../../../apps/web/tests/routes/auth/verify-email.test.tsx) |

## Behavior

- Sign-in is rejected until `emailVerified` is true
- Email link targets `{WEB_APP_URL}/auth/verify-email?token=...`
- The verify page reads `token` and optional `redirectTo` (default `/auth/signin`) and calls `verifyEmail` on mount
- Users can request another verification email from the sign-in / sign-up success UI

## Gaps

- `WEB_APP_URL` must be set or verification links break
- Template HTML does not escape the user name
