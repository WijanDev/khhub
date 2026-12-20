# KH-004 — Add a real admin bootstrap

- **Status:** todo
- **Priority:** P0
- **Area:** auth, users

## Problem

Migration `0003` wiped the Better Auth admin seed. Public signup creates `role: user`. There is no supported way to create the first admin except manual D1 edits. After KH-001 lands on the Start server boundary, missing bootstrap would lock everyone out of admin operations; without KH-001 anyone can self-promote.

This ticket is independent of Hono vs Start. Prefer implementing bootstrap against Better Auth + D1 so it still works after KH-025.

## Outcome

- Documented, one-time bootstrap for the first admin (CLI, migration with a password account, or invite)
- New signups cannot become admin without an existing admin
- Local development notes explain how to get an admin session

## References

- [`apps/api/migrations/0002_better_auth.sql`](../../apps/api/migrations/0002_better_auth.sql)
- [`apps/api/migrations/0003_auth_timestamps.sql`](../../apps/api/migrations/0003_auth_timestamps.sql)
- [docs/features/auth/sign-up.md](../../docs/features/auth/sign-up.md)
- [unify-tanstack-start.md](../unify-tanstack-start.md)
