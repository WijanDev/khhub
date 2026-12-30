# UC-AUTH-007 — Bootstrap the first admin

- **Status:** tested
- **Area:** auth
- **Feature docs:** [docs/features/auth/admin-bootstrap.md](../../features/auth/admin-bootstrap.md)

## Actor and goal

A local operator creates the first admin so admin operations have a supported sign-in, without editing D1 by hand.

## Scope

- In: one-time local CLI bootstrap; invited accounts stay `role: user`; local notes for an admin session
- Out: public hosting; tenant membership

## Preconditions

- Local D1 migrations have been applied
- No user currently has `role: admin`
- Bootstrap email and password are available in the environment or gitignored `.dev.vars`

## Main flow

1. Operator sets bootstrap credentials in gitignored `.dev.vars`
2. Operator runs `npm run bootstrap:admin`
3. The command creates or promotes one verified admin with a password account
4. Operator signs in at `/auth/signin`

## Failure flows

- Missing or invalid email, or a password outside 8–128 characters → command fails and writes nothing
- An admin already exists → command refuses and leaves users unchanged
- Local D1 file is missing → command asks for `npm run db:migrate`

## Authorization

- Anonymous: public signup is closed. Invitation acceptance creates `role: user` and cannot self-promote
- Signed-in user: admin server functions stay forbidden
- Admin: existing admins promote others through the admin server boundary
- Tenant role: not consulted

## Acceptance tests

- [x] Happy path creates a verified admin with a Better Auth password hash
- [x] Second bootstrap is refused
- [x] Missing credentials, short password, and invalid email fail
- [x] Existing signed-up user can be promoted when no admin exists

## Code references

- [`src/server/auth/admin-bootstrap.ts`](../../../src/server/auth/admin-bootstrap.ts)
- [`scripts/bootstrap-admin.ts`](../../../scripts/bootstrap-admin.ts)
- [`src/server/auth/better-auth.ts`](../../../src/server/auth/better-auth.ts)

## Test references

- [`tests/auth/admin-bootstrap.test.ts`](../../../tests/auth/admin-bootstrap.test.ts)
