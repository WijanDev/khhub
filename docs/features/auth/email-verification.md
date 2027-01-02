# Email verification

**Status:** implemented  
**Group:** auth  
**Use case:** [UC-AUTH-003](../../use-cases/auth/UC-AUTH-003-verify-email.md)

## Purpose

Confirm ownership of the account email before password sign-in is allowed. Invitation acceptance marks the invited email verified.

## Code

| Layer          | Path                                                                                                                                             |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Verify page    | [`src/features/auth/presentation/pages/verify-email.tsx`](../../../src/features/auth/presentation/pages/verify-email.tsx)                        |
| Resend card    | [`src/shared/infrastructure/ui/email-verification-card.tsx`](../../../src/shared/infrastructure/ui/email-verification-card.tsx)                  |
| Client helpers | [`src/shared/infrastructure/lib/auth-client.ts`](../../../src/shared/infrastructure/lib/auth-client.ts) (`verifyEmail`, `sendVerificationEmail`) |
| Server         | [`src/server/auth/better-auth.ts`](../../../src/server/auth/better-auth.ts) (`emailVerification`, `requireEmailVerification`)                    |
| Template       | [`src/server/email/application/templates.ts`](../../../src/server/email/application/templates.ts) (`emailVerification`)                          |
| Tokens table   | [`src/server/db/schema.ts`](../../../src/server/db/schema.ts) (`verification`)                                                                   |
| Tests          | [`tests/routes/pages.test.tsx`](../../../tests/routes/pages.test.tsx)                                                                            |

## Behavior

- Sign-in is rejected until `emailVerified` is true
- Email link targets `{WEB_APP_URL}/auth/verify-email?token=...`
- Verification links use the Start `WEB_APP_URL` (`http://localhost:3000` locally)
- The verify page reads `token` and optional `redirectTo` (default `/auth/signin`) and calls `verifyEmail` on mount
- Verify and resend cards use the shared light paper style
- Users can request another verification email from the sign-in UI when an existing unverified account signs in
- Verification mail uses the recipient's saved language, with Spanish when none is saved
- A signed-in visitor who opens `/auth/verify-email` is redirected to `/app/dashboard`

## Gaps

- `WEB_APP_URL` must be set or verification links break
