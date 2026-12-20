# KH-022 — Flatten shared schemas into `src/shared`

- **Status:** backlog
- **Priority:** P1
- **Area:** shared
- **Parent:** KH-020
- **Depends on:** KH-021
- **Process:** [unify-tanstack-start.md](../unify-tanstack-start.md) phase 2

## Problem

Contracts live in [`packages/shared`](../../packages/shared) and are imported as `@khhub/shared`. User schemas still drift from Better Auth.

## Outcome

- Schemas and types live under root `src/shared`
- Apps no longer depend on a workspace package
- KH-010 alignment can land in the same move

## References

- [docs/stack/shared.md](../../docs/stack/shared.md)
- [KH-010](./KH-010-align-shared-user-schema.md)
