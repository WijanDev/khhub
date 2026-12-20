# UC-AUTH-004 — Reset a forgotten password

- **Status:** implemented
- **Area:** auth
- **Tickets:** KH-101
- **Feature docs:** [docs/features/auth/forgot-password.md](../../features/auth/forgot-password.md), [reset-password](../../features/auth/reset-password.md)

## Actor and goal

A user who forgot the password sets a new one from an email link.

## Preconditions

- Account exists
- Reset email can be delivered

## Main flow

1. User submits email on `/auth/forgot-password`
2. Reset email is sent
3. User opens `/auth/reset-password?token=...`
4. User sets a new password
5. User signs in with the new password

## Failure flows

- Missing token → invalid link state
- Weak or mismatched password → validation error

## Authorization

- Anonymous: can request a reset
- Token holder: can set the new password

## Acceptance tests

- [x] Forgot password page — `apps/web/tests/routes/auth/forgot-password.test.tsx`
- [x] Reset password page — `apps/web/tests/routes/auth/reset-password.test.tsx`

Start reset links use the Start `WEB_APP_URL`.

## Code references

- [`apps/web/src/features/auth/presentation/pages/forgot-password.tsx`](../../../apps/web/src/features/auth/presentation/pages/forgot-password.tsx)
- [`apps/web/src/features/auth/presentation/pages/reset-password.tsx`](../../../apps/web/src/features/auth/presentation/pages/reset-password.tsx)

## Test references

- [`apps/web/tests/routes/auth/forgot-password.test.tsx`](../../../apps/web/tests/routes/auth/forgot-password.test.tsx)
- [`apps/web/tests/routes/auth/reset-password.test.tsx`](../../../apps/web/tests/routes/auth/reset-password.test.tsx)
