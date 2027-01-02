# UC-AUTH-003 — Verify email before sign-in

- **Status:** implemented
- **Area:** auth
- **Tickets:** KH-36
- **Feature docs:** [docs/features/auth/email-verification.md](../../features/auth/email-verification.md)

## Actor and goal

The account owner confirms the email address so password sign-in can succeed.

## Preconditions

- An existing account is still unverified
- Verification email contains a valid token
- Invitation acceptance marks the invited email verified, so that path does not need this page

## Main flow

1. User opens `/auth/verify-email?token=...`
2. Client calls Better Auth verify
3. `emailVerified` becomes true
4. User can sign in

## Failure flows

- Missing or expired token → error state
- User can request a new verification email

## Authorization

- Anyone with a valid token can complete verification
- A signed-in visitor who opens `/auth/verify-email` is redirected to `/app/dashboard`

## Acceptance tests

- [x] Verify page behavior — Start verify-email page

Start verification links use the Start `WEB_APP_URL`.

## Code references

- [`src/features/auth/presentation/pages/verify-email.tsx`](../../../src/features/auth/presentation/pages/verify-email.tsx)

## Test references

- [`tests/auth/same-origin-better-auth.test.ts`](../../../tests/auth/same-origin-better-auth.test.ts)

Status note: the current path is the Start verify-email page. The old `apps/` paths are gone.
