# KH-021 — Scaffold a single root TanStack Start app

- **Status:** todo
- **Priority:** P1
- **Area:** architecture
- **Parent:** KH-020
- **Depends on:** KH-111
- **Process:** [unify-tanstack-start.md](../unify-tanstack-start.md) phase 1
- **Use cases:** [UC-PLAT-001](../../docs/use-cases/platform/UC-PLAT-001-unify-tanstack-start.md)
- **Agent loop:** [AGENTS.md](../../AGENTS.md)

## Problem

Start, Vite, Wrangler, and source live under `apps/web` and `apps/api`. File-based routing is disabled in [`apps/web/vite.config.ts`](../../apps/web/vite.config.ts).

## Outcome

- Root `package.json`, `vite.config.ts`, and `wrangler.jsonc` for one Start Worker
- `src/routes/__root.tsx` exists
- File-based routing is enabled
- Old `apps/web` and `apps/api` still run until cutover

## References

- [`apps/web/vite.config.ts`](../../apps/web/vite.config.ts)
- [`apps/web/wrangler.json`](../../apps/web/wrangler.json)
- [`apps/api/wrangler.json`](../../apps/api/wrangler.json)
