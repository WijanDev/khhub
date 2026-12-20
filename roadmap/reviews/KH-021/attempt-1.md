# Review — KH-021 attempt 1

- **Ticket:** KH-021
- **Jira:** KH-5
- **Plan:** `roadmap/plans/KH-021.md`
- **Reviewer:** new agent for this attempt
- **Result:** fail
- **Date:** 2026-12-20

## Checked

- Plan `roadmap/plans/KH-021.md`, Jira KH-5 contract, and local ticket `roadmap/in-progress/KH-021-scaffold-root-start-app.md`
- Diff vs `origin/main` on `cursor/kh-5-scaffold-start-5e8a`
- Confirmed acceptance criteria and the nine confirmed practices
- `tests/scaffold/root-start-app.test.ts`, independent `npm test`, and `npx tsc -p tsconfig.json --noEmit`
- Evidence under `evidence/KH-021/`
- Live apps: `http://localhost:3000/`, `http://localhost:5173/`, `http://localhost:8787/health`
- Docs under `docs/` and in-progress roadmap state
- Secrets, Hono, authorization boundary, ticket stays in-progress

## Findings

1. **Root `package.json` does not declare the Start Worker toolchain.** Confirmed practice 3 says to add Start dependencies on the hybrid root manifest while keeping workspaces. The plan also says to add Start/Router/Cloudflare/Wrangler deps when they are not already root dependencies. `vite.config.ts` imports `@tanstack/react-start/plugin/vite`, `@cloudflare/vite-plugin`, and `@vitejs/plugin-react`. `src/router.tsx` and `src/routes/*.tsx` import `@tanstack/react-router`. Root `wrangler.jsonc` uses `@tanstack/react-start/server-entry`. None of `@tanstack/react-start`, `@tanstack/react-router`, `@cloudflare/vite-plugin`, `@vitejs/plugin-react`, or `wrangler` is declared in root `package.json`. `npm ls` shows those packages only under `@khhub/web` (and `wrangler` also under `@khhub/api`). The live scaffold on port 3000 currently resolves them through workspace hoisting. Expected fix: declare those Start, Router, Cloudflare Vite plugin, React plugin, and Wrangler packages on the root `package.json`, update `package-lock.json`, and extend `tests/scaffold/root-start-app.test.ts` so the root manifest is required to declare them. Keep workspaces and the current `npm run dev` script.

2. **`roadmap/unify-tanstack-start.md` still links KH-021 at the old todo path.** After this change the ticket lives at `roadmap/in-progress/KH-021-scaffold-root-start-app.md`, and `roadmap/todo/KH-021-scaffold-root-start-app.md` is gone. Phase 1 of `roadmap/unify-tanstack-start.md` still points at `./todo/KH-021-scaffold-root-start-app.md`. Expected fix: point that link at `roadmap/in-progress/KH-021-scaffold-root-start-app.md` while the ticket remains in progress.

## Acceptance criteria

- Root `package.json`, `vite.config.ts`, `wrangler.jsonc`, and `src/routes/__root.tsx` exist. Finding 1 still leaves the root manifest short of the Start Worker packages those files import.
- Root `vite.config.ts` calls `tanstackStart()` with no `routeFileIgnorePattern: '.+'`. Live HTML on port 3000 includes file routes `__root__` and `/`.
- Root `wrangler.jsonc` is a Worker config: `main` is `@tanstack/react-start/server-entry`, `nodejs_compat` is set, and there is no Pages `dist/client` output and no D1/KV/R2 bindings.
- Live `apps/web` on port 5173 and `apps/api` `/health` on port 8787 both returned HTTP 200. `npm run dev` remains `turbo run dev`.
- Independent `npm test` passed: 50 files, 1002 tests.
- Scaffold acceptance tests passed: 7 tests covering root files, enabled file-based routing, and the Worker Wrangler target.

## Evidence notes

- Inspected `evidence/KH-021/README.md`, command captures, and HTTP transcripts for the root scaffold, old web, and old API.
- Re-ran scaffold tests and the full `npm test` suite. Both passed.
- Re-checked the three live URLs after the test run. Root `/` returned the placeholder document `KH Hub Start scaffold`. Old web and API stayed up. Those servers were left running.
- `npx tsc -p tsconfig.json --noEmit` passed for the root scaffold. `npm run typecheck` still runs Turbo workspace typecheck only; that script was not in this ticket's required change list.
- Evidence HTTP captures match the live responses. No browser tool capture was stored; the plan allowed HTTP or browser proof.
- No `.dev.vars`, secrets, or new Hono routes were added under `src/`. `docs/` has no Jira key. UC-PLAT-001 is still not marked implemented. Local KH-021 stays `in-progress`.
- Gap: scaffold tests inspect files and config text. They do not start the root server. Runtime proof is the HTTP evidence and the live port 3000 check.
- Gap: scaffold tests do not assert that root `package.json` declares the Start toolchain, so finding 1 is invisible to the current suite.
