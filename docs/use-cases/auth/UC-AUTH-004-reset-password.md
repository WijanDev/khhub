# UC-AUTH-004 — Reset a forgotten password

- **Status:** implemented
- **Area:** auth
- **Tickets:** KH-36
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
- A signed-in visitor who opens `/auth/forgot-password` or `/auth/reset-password` is redirected to `/app/dashboard`

## Acceptance tests

- [x] Forgot password page — Start forgot-password page
- [x] Reset password page — Start reset-password page

Start reset links use the Start `WEB_APP_URL`.

## Code references

- [`src/features/auth/presentation/pages/forgot-password.tsx`](../../../src/features/auth/presentation/pages/forgot-password.tsx)
- [`src/features/auth/presentation/pages/reset-password.tsx`](../../../src/features/auth/presentation/pages/reset-password.tsx)

## Test references

- [`tests/auth/same-origin-better-auth.test.ts`](../../../tests/auth/same-origin-better-auth.test.ts)

Status note: the current path is the Start forgot-password and reset-password pages. The old `apps/` paths are gone.
