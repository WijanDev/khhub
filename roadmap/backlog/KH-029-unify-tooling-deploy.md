# KH-029 — Unify tooling, deploy, and delete workspaces

- **Status:** backlog
- **Priority:** P1
- **Area:** infra, tooling
- **Depends on:** KH-028
- **Process:** [unify-tanstack-start.md](../unify-tanstack-start.md) phases 9–10

## Problem

Scripts, Vitest projects, Wrangler configs, and CI assume npm workspaces and two Cloudflare apps ([`package.json`](../../package.json), [`vitest.config.ts`](../../vitest.config.ts), [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml)).

## Outcome

- Root scripts for dev, build, test, and D1 migrate
- One Wrangler Worker with D1, KV, R2
- `apps/` and `packages/` removed
- KH-014 deploy IDs and domains apply to the unified Worker
- Local D1/KV state is documented for the new Wrangler project

## References

- [KH-014](./KH-014-cloudflare-deploy.md)
- [KH-016](./KH-016-tooling-lint-ci-docs.md)
- [docs/stack/monorepo.md](../../docs/stack/monorepo.md)
