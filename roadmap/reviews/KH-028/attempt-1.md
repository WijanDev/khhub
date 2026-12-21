# Review — KH-028 attempt 1

- **Ticket:** KH-028 (local). Jira KH-12. Not local KH-012 / Jira KH-23.
- **Jira:** KH-12
- **Plan:** `roadmap/plans/KH-028.md`
- **Reviewer:** new agent for this attempt; did not implement the change
- **Result:** pass
- **Date:** 2026-12-21
- **Branch:** `feat/KH-028-remove-hono-client`
- **Commit:** `6554008b59aab6917b163f64150f9c1f6695bbc5`
- **Base:** `origin/main` at `63e0f89e987114cbba877175c2448046cd9d6263`
- **Jira status observed:** Por hacer. This review did not change Jira.

## Checked

- Confirmed plan `roadmap/plans/KH-028.md`, live Jira KH-12 contract, and local ticket `roadmap/in-progress/KH-028-remove-hono-client.md`
- Diff vs `origin/main` on `feat/KH-028-remove-hono-client` at `6554008`
- Earlier unification slices KH-021 through KH-027, including updated root-client assertions
- Tests, evidence under `evidence/KH-028/`, implicated docs, and in-progress roadmap state
- Independent `npm test` after `npm run build -w @khhub/shared`: 60 files, 1100 tests passed
- Independent local start of API `:8787`, `apps/web` `:5173`, and root Start `:3000`

## Acceptance criteria

| Criterion | Result | Evidence |
| --- | --- | --- |
| Root `/` uses a Start server function and does not call `localhost:8787` | met | `src/features/public/presentation/pages/home.tsx` calls `getHello` from `src/functions/hello.ts`. Live `GET http://localhost:3000/` returned `Hello from KH Hub!` and the HTML did not contain `localhost:8787`. |
| Hello with no session returns `{ message: string }` | met | `helloHandler()` returns `{ message: 'Hello from KH Hub!' }`. `getHello` is `createServerFn({ method: 'GET' })` with no session or admin middleware. Live home loaded with no session. |
| Root users, tenants, and users-page purge still use existing server functions | met | Those files are unchanged vs `origin/main`. `src/shared/infrastructure/lib/queries/users.ts` and `tenants.ts` still import `@/functions/`. `src/features/users/presentation/pages/users.tsx` still imports `purgeCache` from `@/functions/cache`. |
| Root `src/` has no `api-client.ts` and no `hono`, `hono/client`, or `@khhub/api` import | met | Root client file is gone. Search of `src/` found none of those imports. |
| Root `package.json` drops `hono` and `@khhub/api`; `@khhub/shared` remains | met | Root `package.json` and lockfile root deps. Workspace packages still declare Hono. |
| `apps/web` and `apps/api` still start; web still uses the Hono client; Hono still mounts the named routes without unused auth middleware | met | No `apps/` or `packages/` files in the diff. Live web home still showed `Hello from Hono API!`. Hono `/hello`, `/users`, and `/storage` still answered without auth. `apps/api/src/index.ts` still mounts those routes and does not use `requireAuth`. |
| Updated root tests and `npm test` pass | met | Independent run: 60 files, 1100 tests passed. KH-028 file `tests/functions/remove-hono-client.test.ts` has 9 tests. |
| `apps/` and `packages/` remain; no Hono route deleted; no `apps/web` behavior change; no storage UI; no membership check | met | Diff is root Start, tests, docs, evidence, and roadmap only. No `src/features/storage`. Live Start `/health`, `/hello`, and `/api/hello` returned 404. |

## Findings

- None

## Checklist notes

- Start remains `1.168.0` in root `package.json`, the lockfile, and the installed package.
- Users, tenants, cache, auth, and storage Start paths were not in the diff. Anonymous Start storage list returned 401. Anonymous `/app/users` redirected to `/auth/signin`.
- `src/server` still has no `cloudflare:workers` import.
- Docs named in the plan match the code. `docs/use-cases/platform/UC-PLAT-001-unify-tanstack-start.md` records the root client removal and leaves “No remaining Hono imports” unchecked. Product docs contain no Jira key.
- Local KH-028 is in `roadmap/in-progress/`. KH-026 and KH-027 remain in `roadmap/done/`.
- Evidence under `evidence/KH-028/` matches the live checks: Start home message, old web Hono message, missing root client, Hono still open, Start `/health` 404. No cookies or secret values were stored there.
- Scope stayed on this ticket. Workspaces, Turbo, Hono server, and `apps/web` Hono client remain for KH-13 / KH-029.

## Non-blocking observations

- `tests/functions/remove-hono-client.test.ts` checks `helloHandler()` and source text rather than invoking `getHello()`. The live no-session home load covers the acceptance criterion.
- The branch is one commit, so failing-first TDD cannot be reconstructed from git history. The new tests exist and pass.
- `roadmap/plans/KH-028.md` still contains planning-time sentences such as the stub Jira description. The confirmed decisions and acceptance criteria in that file match the implementation.

## Evidence notes

- Independent proof: source inspection, `npm test` 1100 passed, live curls on ports 3000 / 5173 / 8787.
- Ticket evidence inspected: `evidence/KH-028/README.md`, command logs, HTTP captures, and screenshots `start-home.png`, `old-web-home.png`, `anon-users-redirect.png`.
- Gaps: none that block a pass.
- Attempt 1 passed with no findings on branch `feat/KH-028-remove-hono-client` at commit `6554008`.
- Local KH-028 stays `in-progress`. Jira KH-12 status is unchanged.
- `apps/web` and `apps/api` stay on Hono until Jira KH-13 / local KH-029.
- This reviewer did not open a PR, merge, or change Jira status.
