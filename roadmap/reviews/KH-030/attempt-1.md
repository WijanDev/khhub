# Review — KH-030 attempt 1

- **Ticket:** KH-030 (local). Jira KH-14. Not local KH-014.
- **Jira:** KH-14
- **Plan:** `roadmap/plans/KH-030.md`
- **Reviewer:** new agent for this attempt; did not implement the change
- **Result:** pass
- **Date:** 2026-12-21
- **Branch:** `cursor/kh-030-rewrite-docs-unified-app-adc2`
- **Commit:** `e763c7613e1333233be98feed90d2c4efc034d55`
- **Base:** `origin/main` at `d2237e455e173e0ff47800c198dcbd14e7d64b12`
- **Jira status observed:** Por hacer. This review did not change Jira.

## Checked

- Confirmed plan, live Jira KH-14 contract, local ticket `roadmap/in-progress/KH-030-rewrite-docs-unified-app.md`
- Diff vs `origin/main` on `cursor/kh-030-rewrite-docs-unified-app-adc2` at `e763c76` (64 files)
- Independent `npm install`, `npx vitest run tests/scaffold/rewrite-docs.test.ts` (10 passed), `npm test` (24 files, 359 tests passed), and `npm run typecheck` (exit 0 after `src/routeTree.gen.ts` existed)
- Current-state docs under `docs/`, README, AGENTS.md, workflow, practices, and unification opening
- Evidence under `evidence/KH-030/`
- Product tree, about-page UI, footer i18n, Start pin, parent KH-020, and historical evidence/done/plans/reviews
- Implementer deviation: cloud branch name

## Acceptance criteria

| Criterion | Result | Evidence |
| --- | --- | --- |
| `docs/docs.md` describes one local TanStack Start app on port 3000 and does not describe a two-origin Hono plus Start monorepo as the current product | met | `docs/docs.md` opens with one local TanStack Start app, diagrams `localhost:3000`, and names server functions and server routes. Independent search found no remaining “REST APIs”, “HTTP surface, CORS, RPC typing”, or “remaining unification docs rewrite stays on KH-030” notes. Those leftovers are still on `origin/main`. |
| `docs/stack/` and `docs/architecture/` describe the root Start Worker, file routes, server functions, server routes, root Wrangler bindings, and root `src/` paths | met | Rewritten pages include `docs/stack/back.md`, `docs/stack/front.md`, `docs/architecture/api.md`, `docs/architecture/overview.md`, `docs/architecture/backend.md`, and `docs/architecture/frontend.md`. Filenames `back.md`, `front.md`, `monorepo.md`, and `api.md` stayed. Titles are now Backend stack, Frontend stack, Local package, and Server boundary architecture. |
| Current-state docs under `docs/` do not describe Hono, workspaces, `apps/`, `packages/`, ports 5173 and 8787, or `api.khhub.app` as the running product | met | Independent search of `docs/` found no `apps/api`, `apps/web`, `packages/shared`, `@khhub/shared`, `localhost:5173`, `localhost:8787`, or `api.khhub.app`. Remaining Hono mentions say it is gone or leftover UI, including `docs/features/public/about.md` and `docs/stack/front.md`. |
| Feature docs point at root `src/`, `src/functions/`, `src/routes/`, `src/server/`, and `tests/`, and do not link deleted `apps/` files | met | All 29 `docs/features/**/*.md` files name at least one of those root paths. Independent search found no markdown links into `apps/`. |
| README local development describes `npm install`, `npm run db:migrate`, and `npm run dev` on port 3000 | met | `README.md` is unchanged vs `origin/main` and still lists those commands and `http://localhost:3000`. |
| Visitor `/` and admin users, tenants, cache purge, auth, and storage still use the existing Start server function and server-route boundary | met | `git diff origin/main...HEAD -- src` is empty. `src/functions/hello.ts` still exports public `getHello`. `src/functions/admin.ts` still has no membership check. `src/routes/api/auth/$.ts` and `src/routes/api/storage` still exist. No Start `/health` route exists. Existing Start tests in the independent `npm test` run passed. |
| New docs tests and `npm test` pass, including the current-state docs scan | met | `tests/scaffold/rewrite-docs.test.ts` has 10 tests covering the docs scan, README runbook, KH-13 assertions, Start boundary, and historical-scan exclusion. Independent run: rewrite-docs 10 passed; full suite 24 files, 359 tests passed. |
| No public hosting config, membership check, storage UI, or product authorization change | met | `package.json`, `wrangler.jsonc`, `vite.config.ts`, CI, and `src/` are unchanged vs `origin/main`. No `deploy` script. No `src/features/storage`. About page and footer Hono strings are unchanged. |

## Findings

- None

## Assignment checks

| Check | Result | Evidence |
| --- | --- | --- |
| Current-state docs describe one Start app on port 3000 | met | `docs/docs.md`, stack, architecture, and feature pages |
| Docs filenames kept and contents rewritten | met | `back.md`, `front.md`, `monorepo.md`, and `api.md` still exist; contents describe the Start Worker |
| Evidence, done tickets, plans, and reviews stayed historical | met | Diff vs `origin/main` adds only `evidence/KH-030/` and `roadmap/plans/KH-030.md`. No change under earlier `evidence/KH-02x/`, `roadmap/done/`, earlier plans, or `roadmap/reviews/` |
| About-page UI was not changed | met | `src/features/public/presentation/pages/about.tsx` still lists Hono and the deleted `apps/` / `packages/` tree. Diff vs `origin/main` is empty. Footer i18n still says Hono + TanStack Start |
| UC-PLAT-001 was not marked implemented | met | `docs/use-cases/platform/UC-PLAT-001-unify-tanstack-start.md` status remains `draft`. Catalog `docs/use-cases/README.md` is unchanged. The docs-rewrite checkbox is now checked |
| Product behavior, authorization, hosting, Vite+, Start upgrade, and lint were not taken | met | No `src/` diff. Start remains `1.168.0` in `package.json`, lockfile, and `node_modules`. No ESLint install. KH-109 / KH-115 files unchanged except a stale KH-030 relative link noted below |
| Docs-scan tests exist and `npm test` passes | met | Independent `npm test`: 359 passed |
| Evidence is under `evidence/KH-030/` | met | Nine files under `evidence/KH-030/`, README names Jira KH-14 |
| Start stays 1.168.0 | met | package.json pin, lockfile, installed package |
| Parent KH-020 was not moved to done | met | `roadmap/todo/KH-020-unify-tanstack-start.md` remains `todo` |

## Deviation judgments

1. **Branch name `cursor/kh-030-rewrite-docs-unified-app-adc2`.** The confirmed plan and `.agents/git-flow.md` name `feat/KH-030-rewrite-docs-unified-app`. The implementer used the cloud-agent branch template instead and recorded that in `roadmap/plans/KH-030.md`. That differs from the plan’s branch name. It does not change ticket identity, scope, acceptance criteria, or the commit under review. This review does not treat it as a failing finding. The same judgment passed KH-029 attempt 1. The synchronizer can open the pull request from the existing branch.

2. **UC-PLAT-001 stays `draft`.** Confirmed decision 8 allowed marking the use case implemented only if rewritten docs and existing Start tests cover its acceptance list. The live Jira contract uses the same “only if” gate. The implementer checked the docs-rewrite item and left status `draft` pending later human confirmation. That matches this assignment’s check that UC-PLAT-001 was not marked implemented. It is not a failing finding.

## Checklist notes

- Ticket identity is Jira KH-14 / local KH-030. Local KH-014 remains `roadmap/backlog/KH-014-park-public-hosting.md`. Local KH-019 remains the storage UI ticket.
- Jira KH-14 is Por hacer, labels include `kh-14`, blocked by KH-13. This review did not write Jira or change status.
- Local KH-030 is in `roadmap/in-progress/`. KH-029 remains in `roadmap/done/`. KH-020 remains in `roadmap/todo/`.
- `.agents/workflow.md` and `.agents/practices.md` now say tests live in `tests/` and the suite is `npm test`. `.agents/use-cases.md` is unchanged, including the Hono-to-server-function illustration.
- `AGENTS.md` dropped the remaining-rewrite note and still describes one Start Worker on port 3000.
- `roadmap/unify-tanstack-start.md` opening now says the running tree is one Start app and the old `apps/` and `packages/` trees are gone. Phase history still records the old paths.
- Security docs still record plaintext `connection_string`, membership not consulted, public signup, missing admin bootstrap, cache purge prefix bug, and parked production hosts.
- Product docs contain no Jira key `KH-14`. UC-PLAT-001 still names local tickets KH-020 through KH-030.
- Evidence stores command output and a home HTTP capture. It does not store cookies, `.dev.vars`, `.wrangler` sqlite, or secret values. Mentions of `AUTH_SECRET` are runbook text only.
- `src/server` still has no `cloudflare:workers` import.
- Scope stayed on this ticket. The 64-file diff is docs, agent docs, tests, evidence, and in-progress roadmap state.

## Non-blocking observations

- `docs/stack/auth.md` still uses “API” and “Web” headings. The body describes same-origin Start auth on port 3000.
- `docs/stack/back.md` still lists path aliases in leftover `tests/vitest.config.ts`. `npm test` loads `vitest.config.ts`. Leftover-file cleanup stays on KH-016.
- After KH-030 moved to `in-progress/`, sibling backlog files still link `./KH-030-rewrite-docs-unified-app.md`: `roadmap/backlog/KH-016-tooling-lint-ci-docs.md`, `roadmap/backlog/KH-109-migrate-vite-plus.md`, and `roadmap/backlog/KH-115-upgrade-tanstack-start.md`. Index files and `unify-tanstack-start.md` were updated.
- `roadmap/unify-tanstack-start.md` still says the remaining phase is the current-state docs rewrite. That is accurate while KH-030 is in progress.
- The branch is one commit, so failing-first TDD cannot be reconstructed from git history. The new tests exist and pass.
- Independent typecheck needed generated `src/routeTree.gen.ts`. That file stays gitignored.
- This reviewer did not start the local Start app. Product source is unchanged vs `origin/main`, and ticket evidence includes a home capture on port 3000.

## Evidence notes

- Independent proof: source inspection, docs search, `npm test` 359 passed, rewrite-docs 10 passed, `npm run typecheck` exit 0, Start 1.168.0, empty `src/` diff vs `origin/main`.
- Ticket evidence inspected: `evidence/KH-030/README.md`, command logs, and `evidence/KH-030/http/start-home.txt`.
- Gaps: none that block a pass.
- Attempt 1 passed with no findings on branch `cursor/kh-030-rewrite-docs-unified-app-adc2` at commit `e763c76`.
- Local KH-030 stays `in-progress`. Jira KH-14 status is unchanged.
- UC-PLAT-001 stays `draft` until the human confirms.
- This reviewer did not open a PR, merge, or change Jira status.
