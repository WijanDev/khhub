# UC-AUTH-002 — Register a new account

- **Status:** partial
- **Area:** auth
- **Tickets:** KH-101, KH-013
- **Feature docs:** [docs/features/auth/sign-up.md](../../features/auth/sign-up.md)

## Actor and goal

A visitor creates an account and is asked to verify email.

## Preconditions

- Email is unused
- Password meets length rules

## Main flow

1. Visitor opens `/auth/signup`
2. Visitor submits name, email, password, confirmation
3. Account is created with role `user`
4. Verification email is sent
5. UI shows the verification notice

## Failure flows

- Mismatched passwords or invalid fields → validation errors
- Email already used → server error on the form

## Authorization

- Anonymous: public signup is currently allowed
- Target product direction may switch to invite-only (KH-013)

## Acceptance tests

- [x] Form render and validation — `apps/web/tests/routes/auth/signup.test.tsx`
- [ ] New user cannot access admin operations

Root Start signup talks to the Start origin at `/api/auth`.

## Code references

- [`apps/web/src/features/auth/presentation/pages/signup.tsx`](../../../apps/web/src/features/auth/presentation/pages/signup.tsx)
- [`src/features/auth/presentation/pages/signup.tsx`](../../../src/features/auth/presentation/pages/signup.tsx)
- [`src/routes/api/auth/$.ts`](../../../src/routes/api/auth/$.ts)

## Test references

- [`apps/web/tests/routes/auth/signup.test.tsx`](../../../apps/web/tests/routes/auth/signup.test.tsx)
