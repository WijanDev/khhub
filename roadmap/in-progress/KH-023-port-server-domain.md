# KH-023 — Port the server domain off Hono Context

- **Status:** in-progress
- **Priority:** P1
- **Area:** server
- **Parent:** KH-020
- **Depends on:** KH-021, KH-022
- **Plan:** [roadmap/plans/KH-023.md](../plans/KH-023.md)
- **Process:** [unify-tanstack-start.md](../unify-tanstack-start.md) phase 3
- **Use cases:** [UC-PLAT-001](../../docs/use-cases/platform/UC-PLAT-001-unify-tanstack-start.md)

## Problem

Use-case factories take Hono `Context` and read `c.env` ([`apps/api/src/features/users/application/use-cases/users-use-cases.ts`](../../apps/api/src/features/users/application/use-cases/users-use-cases.ts)). Server code lives under `apps/api/src`.

## Outcome

- Drizzle, use cases, repositories, email, KV, R2, `Env`, and Better Auth config live in `src/server`
- Factories take runtime bindings or a small env object
- Use-case classes stay; Hono routers stay in `apps/api` until a later ticket

## References

- [docs/architecture/backend.md](../../docs/architecture/backend.md)
- [`src/server/db/schema.ts`](../../src/server/db/schema.ts)
- [`src/server/users/users-use-cases.ts`](../../src/server/users/users-use-cases.ts)
- Evidence: [`evidence/KH-023/`](../../evidence/KH-023/)
