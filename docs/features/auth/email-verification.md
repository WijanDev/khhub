# Email verification

**Status:** implemented  
**Group:** auth  
**Use case:** [UC-AUTH-003](../../use-cases/auth/UC-AUTH-003-verify-email.md)

## Purpose

Confirm ownership of the signup email before password sign-in is allowed.

## Code

| Layer | Path |
| --- | --- |
| Verify page | [`apps/web/src/features/auth/presentation/pages/verify-email.tsx`](../../../apps/web/src/features/auth/presentation/pages/verify-email.tsx) and root [`src/features/auth/presentation/pages/verify-email.tsx`](../../../src/features/auth/presentation/pages/verify-email.tsx) |
| Resend card | [`apps/web/src/shared/infrastructure/ui/email-verification-card.tsx`](../../../apps/web/src/shared/infrastructure/ui/email-verification-card.tsx) |
| Client helpers | [`apps/web/src/shared/infrastructure/lib/auth-client.ts`](../../../apps/web/src/shared/infrastructure/lib/auth-client.ts) (`verifyEmail`, `sendVerificationEmail`) |
| Server | [`src/server/auth/better-auth.ts`](../../../src/server/auth/better-auth.ts) (`emailVerification`, `requireEmailVerification`) |
| Template | [`src/server/email/application/templates.ts`](../../../src/server/email/application/templates.ts) (`emailVerification`) |
| Tokens table | [`src/server/db/schema.ts`](../../../src/server/db/schema.ts) (`verification`) |
| Tests | [`apps/web/tests/routes/auth/verify-email.test.tsx`](../../../apps/web/tests/routes/auth/verify-email.test.tsx) |

## Behavior

- Sign-in is rejected until `emailVerified` is true
- Email link targets `{WEB_APP_URL}/auth/verify-email?token=...`
- Start verification links use the Start `WEB_APP_URL` (`http://localhost:3000` locally)
- The verify page reads `token` and optional `redirectTo` (default `/auth/signin`) and calls `verifyEmail` on mount
- Users can request another verification email from the sign-in / sign-up success UI

## Gaps

- `WEB_APP_URL` must be set or verification links break
- Template HTML does not escape the user name
