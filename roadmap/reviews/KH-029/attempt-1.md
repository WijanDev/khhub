# Review — KH-029 attempt 1

- **Ticket:** KH-029 (local). Jira KH-13. Not local KH-013.
- **Jira:** KH-13
- **Plan:** `roadmap/plans/KH-029.md`
- **Reviewer:** new agent for this attempt; did not implement the change
- **Result:** pass
- **Date:** 2026-12-21
- **Branch:** `cursor/feat-kh-029-unify-tooling-deploy-1ddb`
- **Commit:** `e3d175feb53eae5c74d95e15e4f75a1797bbc152`
- **Base:** `origin/main` at `1097b142ed9a572f2ee895021ef1b937e2bfb1f5`
- **Jira status observed:** Por hacer. This review did not change Jira.

## Checked

- Confirmed plan, live Jira KH-13 contract, local ticket `roadmap/in-progress/KH-029-unify-tooling-deploy.md`
- Diff vs `origin/main` on `cursor/feat-kh-029-unify-tooling-deploy-1ddb` at `e3d175f`
- Independent `npm install`, `npm test` (23 files, 349 tests passed), `npm run test:coverage` (exit 0), and `npm run typecheck` (exit 0 after `src/routeTree.gen.ts` existed)
- Independent `npm run db:migrate` against local `khhub-start-db` and `npm run dev` on port 3000
- Live curls: `/`, `/auth/signin`, anonymous `/app/users` and `/app/tenants`, anonymous storage list, `/health`, `/api/auth/get-session`
- Evidence under `evidence/KH-029/`, implicated docs, and in-progress roadmap state
- Implementer deviations: cloud branch name, and root `tsconfig.json` `declaration` / `declarationMap` false

## Acceptance criteria

| Criterion | Result | Evidence |
| --- | --- | --- |
| Fresh install, `npm run db:migrate` and `npm run dev`: Start app on port 3000; migrations apply from root `migrations/` to `khhub-start-db` | met | `package.json` `db:migrate` is `wrangler d1 migrations apply khhub-start-db --local`. Independent migrate applied `0001`–`0003` from `migrations/` into root `.wrangler/state`. Independent `npm run dev` printed `Local: http://localhost:3000/`. `GET http://localhost:3000/` returned 200 and `Hello from KH Hub!`. |
| Root `package.json`: no `workspaces`, no Turbo scripts, `npm run dev` starts the root Start app, `npm test` runs the root Vitest config | met | Root `package.json` has no `workspaces`. `dev` is `vite dev --port 3000`. `test` is `vitest run`. Independent `npm test` ran project `khhub-root` from `vitest.config.ts`. |
| `apps/` and `packages/` gone, `turbo.json` gone, no remaining source import of `hono`, `hono/client`, `@hono/zod-validator`, `@khhub/api`, or `@khhub/shared` | met | Those paths are absent on the checked-out tree. Search of `src/` found none of those imports. Auth pages import `@shared/types/auth`. Lockfile has no `apps/` or `packages/` entries and no Hono packages. |
| Root `wrangler.jsonc` is the only Wrangler config, binds D1, KV, and R2, `migrations_dir` is `migrations` | met | Only `wrangler.jsonc` exists outside `node_modules`. It binds `khhub-start-db`, `CACHE` / `local-khhub-start-cache`, and `khhub-start-storage`. SQL files match `origin/main` `apps/api/migrations` hashes. |
| Local development docs describe root `.wrangler/` state and do not tell the developer to start ports 5173 or 8787 | met | `README.md`, `AGENTS.md`, `docs/docs.md`, `docs/stack/infra.md`, `docs/stack/database.md`, and `docs/stack/monorepo.md` describe root `.wrangler/` and port 3000. They do not mention 5173 or 8787. |
| CI installs the root package, does not build `@khhub/shared`, runs coverage, Sonar points at the root tree | met | `.github/workflows/ci.yml` runs `npm ci --ignore-scripts` then `npm run test:coverage`. The shared-package build step is gone. `sonar-project.properties` has `sonar.sources=src` and `sonar.tests=tests`. CI still has no typecheck or ESLint step. |
| Visitor `/` and admin users, tenants, cache purge, auth, and storage still use the existing Start server-function and server-route boundary | met | Product files under `src/functions`, `src/routes`, and the users/tenants/cache/storage domain are unchanged vs `origin/main`. Home still calls `getHello`. Live `/` showed the Start hello. `/api/auth/get-session` returned `null`. Anonymous storage list returned 401. Anonymous `/app/users` and `/app/tenants` redirected to `/auth/signin`. `src/functions/admin.ts` still checks session, ban, and admin role. |
| Updated root tests and `npm test` pass, including ported server-domain unit tests | met | Independent run: 23 files, 349 tests passed. Ported files exist under `tests/server/` for email, KV, R2, schema/db, and tenant persistence. Hono router tests, `apps/web` tests, and `packages/shared` shim tests are gone with those trees. |
| No public hosting config, no membership check, no storage UI, no cache-purge prefix fix | met | No deploy script. No `src/features/storage`. `src/server/cache/infrastructure/kv-cache.ts` is unchanged, including `purgeByType('users')` using prefix `users:`. Wrangler still has placeholder local ids and no production hosts. |

## Findings

- None

## Deviation judgments

1. **Branch name `cursor/feat-kh-029-unify-tooling-deploy-1ddb`.** The confirmed plan and `.agents/git-flow.md` name `feat/KH-029-unify-tooling-deploy`. The implementer used the cloud-agent branch template instead. That is a process deviation from the plan’s branch name. It does not change ticket scope, acceptance criteria, or the commit under review. This review does not treat it as a failing finding. The synchronizer can open the pull request from the existing branch.

2. **Root `tsconfig.json` sets `declaration` and `declarationMap` to false.** `tsconfig.base.json` still has both true, and `noEmit` true. Independent `tsc --noEmit` with those flags forced true failed with TS4023 on Start server-route exports (`createHandlersSymbol`). With the committed false flags, `npm run typecheck` exited 0. The plan allowed widening root `tsconfig.json` so `tsc --noEmit` typechecks `src/`. This does not violate the plan.

## Checklist notes

- Start remains `1.168.0` in `package.json`, the lockfile, and the installed package. KH-115 and KH-109 files are unchanged. Vite+ is absent.
- `getAuth` and `development-secret-change-in-production` are gone from `src/server/auth/better-auth.ts`. `getStartAuth` still throws when `AUTH_SECRET` is missing. No strong-secret length check was added.
- Local D1 is `khhub-start-db` under root `.wrangler/state`. No sqlite, `.wrangler` state, or `.dev.vars` is committed. Docs say API-era local data was not copied.
- `src/server` still has no `cloudflare:workers` import. No Start `/health` route exists. Live `/health` returned 404.
- Product authorization files are unchanged. Membership is not consulted on the Start admin boundary.
- Public hosting, lint install, CI typecheck, and the cache-purge prefix stayed out.
- Docs named in the plan match the code. `docs/use-cases/platform/UC-PLAT-001-unify-tanstack-start.md` checks “No remaining Hono imports” and leaves the use case unimplemented while KH-030 remains. Product docs contain no Jira key.
- Local KH-029 is in `roadmap/in-progress/`. KH-028 remains in `roadmap/done/`.
- Evidence under `evidence/KH-029/` matches the independent checks. No cookies or secret values were stored there.
- Scope stayed on this ticket.

## Non-blocking observations

- `tests/vitest.config.ts` still exists and is unused. `npm test` loads `vitest.config.ts`. Leftover-file cleanup stays on KH-016.
- Some docs pages deferred to KH-030 still describe the deleted two-origin tree, including `docs/stack/front.md`, `docs/stack/back.md`, and `docs/architecture/api.md`. The implicated runbook pages named by this ticket were updated.
- Evidence screenshots `evidence/KH-029/screenshots/signin.png`, `anon-users-redirect.png`, and `anon-tenants-redirect.png` are byte-identical sign-in captures. That is consistent with both anonymous routes landing on `/auth/signin`. The HTTP transcripts prove the redirects.
- The branch is one commit, so failing-first TDD cannot be reconstructed from git history. The new tests exist and pass.
- `roadmap/plans/KH-029.md` records the cloud branch name. The confirmed store plan still names `feat/KH-029-unify-tooling-deploy`.
- Independent `vite dev --port 3000` answered on `localhost` / `::1`. `127.0.0.1:3000` refused the connection. The acceptance criterion asks for port 3000, which `http://localhost:3000/` served.

## Evidence notes

- Independent proof: source inspection, `npm test` 349 passed, `npm run typecheck` exit 0, `npm run db:migrate` on `khhub-start-db`, live curls on port 3000.
- Ticket evidence inspected: `evidence/KH-029/README.md`, command logs, HTTP captures, and screenshots `start-home.png`, `signin.png`, `anon-users-redirect.png`, `anon-tenants-redirect.png`.
- Gaps: none that block a pass.
- Attempt 1 passed with no findings on branch `cursor/feat-kh-029-unify-tooling-deploy-1ddb` at commit `e3d175f`.
- Local KH-029 stays `in-progress`. Jira KH-13 status is unchanged.
- This reviewer did not open a PR, merge, or change Jira status.
