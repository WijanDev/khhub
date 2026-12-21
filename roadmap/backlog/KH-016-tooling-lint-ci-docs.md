# KH-016 — Repair lint, CI gaps, README, and leftover files

- **Status:** backlog
- **Priority:** P2
- **Area:** tooling
- **Depends on:** KH-029 for workspace/CI layout

## Problem

- `lint` scripts call ESLint, which is not installed
- CI runs tests + Sonar only
- Stale files: old coverage HTML if it reappears, unused tenant manager
- `clean` uses Unix `rm`
- Node version drift (`.nvmrc` 20 vs CI 24)
- Vitest and CI currently assume [`apps/*/vitest.config.ts`](../../vitest.config.ts) and workspace packages

## Outcome

Working lint, CI that typechecks, leftovers removed. After flatten, CI and Vitest run against the single root app. README and agent docs are already current.

## References

- [KH-029](../done/KH-029-unify-tooling-deploy.md)
- [KH-030](../done/KH-030-rewrite-docs-unified-app.md)
