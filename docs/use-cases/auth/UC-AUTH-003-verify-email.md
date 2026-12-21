# UC-AUTH-003 — Verify email before sign-in

- **Status:** implemented
- **Area:** auth
- **Tickets:** KH-101
- **Feature docs:** [docs/features/auth/email-verification.md](../../features/auth/email-verification.md)

## Actor and goal

The account owner confirms the email address so password sign-in can succeed.

## Preconditions

- Signup created an unverified user
- Verification email contains a valid token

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

## Acceptance tests

- [x] Verify page behavior — Start verify-email page

Start verification links use the Start `WEB_APP_URL`.

## Code references

- [`src/features/auth/presentation/pages/verify-email.tsx`](../../../src/features/auth/presentation/pages/verify-email.tsx)

## Test references

- [`tests/auth/same-origin-better-auth.test.ts`](../../../tests/auth/same-origin-better-auth.test.ts)

Status note: the current path is the Start verify-email page. The old `apps/` paths are gone.
