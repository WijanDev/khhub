# KH-023 — Port the server domain off Hono Context

- **Status:** backlog
- **Priority:** P1
- **Area:** server
- **Parent:** KH-020
- **Depends on:** KH-021, KH-022
- **Process:** [unify-tanstack-start.md](../unify-tanstack-start.md) phase 3

## Problem

Use-case factories take Hono `Context` and read `c.env` ([`users-use-cases.ts`](../../apps/api/src/features/users/application/use-cases/users-use-cases.ts)). Server code lives under `apps/api/src`.

## Outcome

- Drizzle, use cases, repositories, email, KV, and R2 live in `src/server`
- Factories take runtime bindings or a small env object
- Use-case classes stay; Hono routers are not required for this ticket

## References

- [docs/architecture/backend.md](../../docs/architecture/backend.md)
- [`apps/api/src/shared/infrastructure/db/schema.ts`](../../apps/api/src/shared/infrastructure/db/schema.ts)
