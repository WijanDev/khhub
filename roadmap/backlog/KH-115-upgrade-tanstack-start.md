# KH-115 — Upgrade TanStack Start to the latest stable version

- **Status:** backlog
- **Priority:** P1
- **Area:** tooling, architecture
- **Parent:** none
- **Depends on:** KH-030
- **Jira:** KH-46
- **Jira depends on:** KH-44
- **Use cases:** none (chore: dependency upgrade)

## Problem

The root Start app is on `@tanstack/react-start` 1.168.0, the first line used so KH-027 / Jira KH-11 could call `createCsrfMiddleware`. That pin is behind the latest stable Start. Latest stable checked on 2026-12-21 is `@tanstack/react-start` 1.170.1 and `@tanstack/react-router` 1.171.0. Start 1.170.1 requires Vite `>=8.0.0`. The repo declares Vite `^7.3.0`.

KH-11 stays on Start 1.168.0. This ticket is the later upgrade.

## Outcome

- `@tanstack/react-start` and `@tanstack/react-router` are the latest stable releases at implementation time
- Related Start and Router packages required by that pair are updated with them
- Vite satisfies the Start peer requirement (`>=8.0.0` for 1.170.1)
- Node satisfies the Start engine requirement when the installed package requires it
- `createCsrfMiddleware` still protects mutating Start routes
- The upgrade target is latest stable, not 1.168.0

## Test plan

- `npm test` and `npm run typecheck` pass
- Existing Start CSRF checks still allow same-origin mutating requests and deny cross-origin mutating requests
- `package.json` and the lockfile show the latest stable Start and Router versions, and Vite 8 or later when that Start release requires it

## Evidence

- `evidence/KH-115/`

## Docs to update

- [`docs/stack/front.md`](../../docs/stack/front.md)
- [`docs/docs.md`](../../docs/docs.md)
- Other implicated `docs/` files that name the Start, Router, or Vite versions

## Order

This ticket sits after PR automation Jira KH-44. KH-44 stays after TanStack Start unification (parent local KH-020 / Jira KH-4, last slice KH-030 / Jira KH-14). Vite+ remains [KH-109](./KH-109-migrate-vite-plus.md) and is out of scope here.

## References

- [KH-020](../todo/KH-020-unify-tanstack-start.md)
- [KH-030](./KH-030-rewrite-docs-unified-app.md)
- [KH-027](../in-progress/KH-027-storage-server-routes.md)
- [KH-109](./KH-109-migrate-vite-plus.md)
- Jira KH-4, KH-11, KH-14, KH-44, KH-46
- [`package.json`](../../package.json)
