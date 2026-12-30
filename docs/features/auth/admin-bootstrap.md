# Admin bootstrap

**Status:** implemented  
**Group:** auth  
**Use case:** [UC-AUTH-007](../../use-cases/auth/UC-AUTH-007-bootstrap-admin.md)

## Purpose

Create the first admin on a local database that has no admin. Invitation acceptance creates `role: user`. After migration `0003` there is no remaining admin seed.

## Code

| Layer | Path |
| --- | --- |
| Bootstrap logic | [`src/server/auth/admin-bootstrap.ts`](../../../src/server/auth/admin-bootstrap.ts) |
| CLI | [`scripts/bootstrap-admin.ts`](../../../scripts/bootstrap-admin.ts) |
| Signup role lock | [`src/server/auth/better-auth.ts`](../../../src/server/auth/better-auth.ts) |
| Local secrets template | [`.dev.vars.example`](../../../.dev.vars.example) |
| Tests | [`tests/auth/admin-bootstrap.test.ts`](../../../tests/auth/admin-bootstrap.test.ts) |

## Behavior

- `npm run bootstrap:admin` reads `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD`, and optional `BOOTSTRAP_ADMIN_NAME` from the environment or gitignored `.dev.vars`
- The command writes the local Start D1 file under `.wrangler/state`
- The first admin is email-verified and gets a Better Auth credential password hash
- If that email already belongs to a signed-up user and no admin exists, the command promotes that user and sets the bootstrap password
- If any admin already exists, the command refuses
- Invitation acceptance creates `role: user`. A new invited account cannot become admin until an existing admin promotes them
- Bootstrap credentials stay out of git. `.dev.vars.example` leaves the password empty

## Local admin session

1. Copy `.dev.vars.example` to `.dev.vars` and fill `AUTH_SECRET`
2. Set `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` in `.dev.vars`
3. `npm run db:migrate`
4. `npm run bootstrap:admin`
5. `npm run dev` and sign in at `/auth/signin`

## Gaps

- The CLI targets local D1. Public hosting stays parked
- Invite-only onboarding is implemented separately from this bootstrap command
