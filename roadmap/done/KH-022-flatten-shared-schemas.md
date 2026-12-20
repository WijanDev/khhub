# KH-022 — Flatten shared schemas into `src/shared`

- **Status:** done
- **Priority:** P1
- **Area:** shared
- **Parent:** KH-020
- **Depends on:** KH-021
- **Plan:** [roadmap/plans/KH-022.md](../plans/KH-022.md)
- **Process:** [unify-tanstack-start.md](../unify-tanstack-start.md) phase 2
- **Use cases:** [UC-PLAT-001](../../docs/use-cases/platform/UC-PLAT-001-unify-tanstack-start.md)

## Problem

Contracts live in [`packages/shared`](../../packages/shared) and are imported as `@khhub/shared`. User schemas still drift from Better Auth.

## Outcome

- Schemas and types live under root `src/shared`
- `packages/shared` remains a re-export shim until workspaces are deleted
- User schemas use Better Auth fields `image`, `role`, and `banned`

## References

- [docs/stack/shared.md](../../docs/stack/shared.md)
- [KH-010](../backlog/KH-010-align-shared-user-schema.md)
- Evidence: [`evidence/KH-022/`](../../evidence/KH-022/)
