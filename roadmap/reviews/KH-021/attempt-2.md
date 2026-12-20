# Review — KH-021 attempt 2

- **Ticket:** KH-021
- **Jira:** KH-5
- **Plan:** `roadmap/plans/KH-021.md`
- **Reviewer:** new agent for this attempt
- **Result:** pass
- **Date:** 2026-12-20

## Checked

- Plan `roadmap/plans/KH-021.md`, Jira KH-5 contract in that plan, and local ticket `roadmap/in-progress/KH-021-scaffold-root-start-app.md`
- Diff vs `origin/main` on `cursor/kh-5-scaffold-start-5e8a`
- Attempt-1 findings in `roadmap/reviews/KH-021/attempt-1.md`
- Confirmed acceptance criteria and the nine confirmed practices
- `tests/scaffold/root-start-app.test.ts`, independent scaffold tests, and independent `npm test`
- Evidence under `evidence/KH-021/`
- Live apps: `http://localhost:3000/`, `http://localhost:5173/`, `http://localhost:8787/health`
- Docs under `docs/` and in-progress roadmap state
- Secrets, Hono, authorization boundary, ticket stays in-progress

## Findings

- None

## Attempt-1 findings

1. **Fixed.** Root `package.json` now declares `@tanstack/react-start` and `@tanstack/react-router` in `dependencies`, and `@cloudflare/vite-plugin`, `@vitejs/plugin-react`, and `wrangler` in `devDependencies`. `package-lock.json` records those root declarations. `tests/scaffold/root-start-app.test.ts` asserts the five packages on the root manifest. Workspaces remain `apps/*` and `packages/*`. `npm run dev` remains `turbo run dev`. `npm ls --depth=0` resolves those packages from the root package.

2. **Fixed.** Phase 1 of `roadmap/unify-tanstack-start.md` now links KH-021 at `./in-progress/KH-021-scaffold-root-start-app.md`. The todo ticket file is gone.

## Acceptance criteria

- Root `package.json`, `vite.config.ts`, `wrangler.jsonc`, and `src/routes/__root.tsx` exist for one Start Worker.
- Root `vite.config.ts` calls `tanstackStart()` with no `routeFileIgnorePattern: '.+'`. Live HTML on port 3000 includes file routes `__root__` and `/`.
- Root `wrangler.jsonc` is a Worker config: `main` is `@tanstack/react-start/server-entry`, `nodejs_compat` is set, and there is no Pages `dist/client` output and no D1/KV/R2 bindings.
- Live `apps/web` on port 5173 and `apps/api` `/health` on port 8787 both returned HTTP 200 after the test run. `npm run dev` remains `turbo run dev`.
- Independent `npm test` passed: 50 files, 1003 tests.
- Scaffold acceptance tests passed: 8 tests covering root files, enabled file-based routing, the Worker Wrangler target, and the root Start toolchain declarations.

## Evidence notes

- Inspected `evidence/KH-021/README.md`, command captures, and HTTP transcripts for the root scaffold, old web, and old API.
- Re-ran scaffold tests and the full `npm test` suite. Both passed.
- Re-checked the three live URLs after the test run. Root `/` returned the placeholder document `KH Hub Start scaffold`. Old web and API stayed up. Those servers were left running.
- Evidence HTTP captures match the live responses. No browser tool capture was stored; the plan allowed HTTP or browser proof.
- No `.dev.vars`, secrets, or new Hono routes were added under `src/`. `docs/` has no Jira key. UC-PLAT-001 is still not marked implemented. Local KH-021 stays `in-progress`.
- Gap: scaffold tests inspect files and config text. They do not start the root server. Runtime proof is the HTTP evidence and the live port 3000 check.
