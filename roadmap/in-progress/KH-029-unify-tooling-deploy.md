# KH-029 — Unify local tooling and delete workspaces

- **Status:** in-progress
- **Priority:** P1
- **Area:** infra, tooling
- **Parent:** KH-020
- **Depends on:** KH-028
- **Plan:** [roadmap/plans/KH-029.md](../plans/KH-029.md)
- **Process:** [unify-tanstack-start.md](../unify-tanstack-start.md) phases 9–10

## Problem

Scripts, Vitest projects, Wrangler configs, and CI assume npm workspaces and two local apps ([`package.json`](../../package.json), [`vitest.config.ts`](../../vitest.config.ts), [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml)).

## Outcome

- Root scripts for dev, build, test, and D1 migrate
- One local Worker config with D1, KV, R2
- `apps/` and `packages/` removed
- Local D1/KV state is documented for the new Wrangler project
- Public hosting and deploy stay in parked [KH-014](../backlog/KH-014-park-public-hosting.md)

## References

- [KH-016](../backlog/KH-016-tooling-lint-ci-docs.md)
- [docs/stack/monorepo.md](../../docs/stack/monorepo.md)
- Evidence: `evidence/KH-029/`
