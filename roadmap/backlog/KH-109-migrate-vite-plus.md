# KH-109 — Migrate the unified app toolchain to Vite+

- **Status:** backlog
- **Priority:** P1
- **Area:** tooling
- **Depends on:** KH-029, KH-030
- **Use cases:** none (chore: toolchain)

## Problem

KH Hub still uses separate Vite, Vitest, and workspace configs. The chosen target is Vite+ (`vp`) as the unified web toolchain: Vite, Vitest, Oxlint, Oxfmt, and Vite Task. Vitest browser mode, which drives Playwright underneath, is the chosen path for browser tests and visual evidence.

Do not start this migration before the TanStack Start unification. Migrating the current two-app monorepo would be thrown away by KH-021–KH-030.

## Outcome

- One Start app on Vite+
- `vp migrate` (or the equivalent manual steps) applied at the repo root
- Test imports and config follow current Vite+ / Vitest docs
- Node, CI, and `.nvmrc` match the Vite+ / Vitest 5 runtime requirement
- Vitest browser mode enabled with the Playwright provider for real-browser flows
- Visual evidence captured from that suite into `evidence/<ticket-id>/`
- Agent operating system updated in the same change:
  - [`AGENTS.md`](../../AGENTS.md)
  - [`.agents/workflow.md`](../../.agents/workflow.md)
  - [`.agents/practices.md`](../../.agents/practices.md)
  - [`.agents/skills/capture-evidence/SKILL.md`](../../.agents/skills/capture-evidence/SKILL.md)
  - [`.agents/skills/develop-feature/SKILL.md`](../../.agents/skills/develop-feature/SKILL.md)
  - [`evidence/README.md`](../../evidence/README.md)
  - [`docs/stack/testing.md`](../../docs/stack/testing.md)
  - [`docs/docs.md`](../../docs/docs.md)
- Commands in `AGENTS.md` switch from `npm test` / `npm run typecheck` to the Vite+ equivalents once they are the real scripts

## Test plan

- `vp check` and `vp test` pass on the unified app
- Browser-mode smoke covers one public page and one authenticated page
- Evidence screenshots land in `evidence/KH-109/`

## Docs to update

- Agent folder and `AGENTS.md` as listed above
- `docs/stack/testing.md`, `docs/stack/monorepo.md`, `docs/docs.md`

## References

- [KH-029](../done/KH-029-unify-tooling-deploy.md)
- [KH-030](../done/KH-030-rewrite-docs-unified-app.md)
- [KH-108](./KH-108-playwright-evidence.md)
- [Vite+](https://viteplus.dev/)
- [Vitest browser mode](https://vitest.dev/guide/browser/)
