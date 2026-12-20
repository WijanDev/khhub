# KH-010 — Align shared user schemas with Better Auth

- **Status:** backlog
- **Priority:** P1
- **Area:** shared, users
- **Can land with:** KH-022

## Problem

`@khhub/shared` `UserSchema` still uses `avatarUrl` and `status`. The live user model uses Better Auth fields (`image`, `role`, `banned`). The users Hono router keeps a local `UpdateUserApiSchema`.

## Outcome

Types and Zod schemas match D1/Better Auth. After flatten they live in `src/shared` and both UI and server functions import the same update schema.

## Notes

KH-022 aligned `UserSchema` and `UpdateUserSchema` with `image`, `role`, and `banned`, and pointed the users Hono router at `UpdateUserSchema`. Date-field string versus integer drift remains. This ticket stays in backlog until a later confirmation closes it. Server functions still land later.

## References

- [`src/shared/types/user.ts`](../../src/shared/types/user.ts)
- [docs/stack/shared.md](../../docs/stack/shared.md)
- [KH-022](../in-progress/KH-022-flatten-shared-schemas.md)
