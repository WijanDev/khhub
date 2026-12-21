# KH-030 — Rewrite docs for the unified Start app

- **Status:** in-progress
- **Priority:** P2
- **Area:** docs
- **Parent:** KH-020
- **Depends on:** KH-029
- **Plan:** [roadmap/plans/KH-030.md](../plans/KH-030.md)
- **Process:** [unify-tanstack-start.md](../unify-tanstack-start.md) phase 11

## Problem

[`docs/`](../../docs/docs.md) describes a two-origin Hono + Start monorepo. After unification that map is wrong.

## Outcome

- `docs/docs.md`, stack, architecture, and feature files describe one Start app
- Hono, workspaces, and `api.khhub.app` are gone from the current-state docs
- README matches the unified app

## References

- [docs/docs.md](../../docs/docs.md)
- [docs/stack/back.md](../../docs/stack/back.md)
- [docs/architecture/overview.md](../../docs/architecture/overview.md)
- Evidence: `evidence/KH-030/`
