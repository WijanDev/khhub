# Review — KH-46 attempt 1

- **Jira:** KH-46
- **Plan:** `roadmap/plans/KH-46.md`
- **Reviewer:** new agent for this attempt; did not implement the change
- **Result:** pass
- **Date:** 2026-12-24
- **Branch:** `cursor/kh-46-upgrade-tanstack-start-6161`
- **Commit:** `5749127b9a1c1b38ae9c463ef98696cd34610367`
- **Base:** `origin/main` at `0d6df868057324f5abd495468925a64361f14b79`
- **Jira status observed:** En curso. This review did not change Jira.

## Checked

- Plan and confirmed Jira acceptance criteria
- Diff vs ticket scope
- Acceptance criteria
- Tests
- Evidence under `evidence/KH-46/`
- Docs match the code
- No local ticket file was added

Also inspected:

- Live Jira KH-46 via `getJiraIssue` and `listJiraIssueComments` (`cloudId` `97671d09-1e07-467f-ab58-8aea230d45dd`). Summary, Outcome, Scope, and Given/When/Then acceptance criteria match the confirmed plan. Status En curso. Comment count 0. Updated `2026-12-24T12:14+0100`. Not Finalizado. Blocked by KH-44, which remains En revisión; the confirmed plan records Wijan Ruiz authorization to start KH-46 on 2026-12-24.
- Confirmed plan `roadmap/plans/KH-46.md`
- `git diff origin/main...HEAD` on `cursor/kh-46-upgrade-tanstack-start-6161` (working tree clean before this review file)
- `package.json`, `package-lock.json`, `.nvmrc`, `src/functions/cache.ts`, `src/functions/tenants.ts`, `src/functions/users.ts`, mutating storage routes that still call `createCsrfMiddleware()`, and `tests/scaffold/upgrade-tanstack-start.test.ts`
- npm registry `latest` on 2026-12-24: `@tanstack/react-start` 1.170.3, `@tanstack/react-router` 1.172.1, `@tanstack/react-router-ssr-query` 1.167.4, `vite` 8.4.6. Installed Start 1.170.3 depends on Router 1.172.1. Those versions are later than the 1.170.1 / 1.171.0 pair frozen on 2026-12-21, and they are not 1.168.0
- Installed Start `engines.node` `>=22.12.0` and peer `vite` `>=8.0.0`. Installed `createServerFn` exposes `.validator()` and does not expose `.inputValidator()`. `createCsrfMiddleware` remains an export
- Official TanStack Start server-function docs: validation uses `.validator()`; `createCsrfMiddleware()` still protects mutating requests
- `docs/docs.md`, `docs/stack/front.md`, `docs/stack/back.md`, `docs/stack/monorepo.md`, and `docs/stack/testing.md`
- Out of scope: Vite+, KH-33, KH-32, KH-55, KH-56, Dependabot, CI coverage gate, public hosting, `wrangler.jsonc`, Cloudflare plugin v2
- Independent Node 24 checks: targeted KH-46 and CSRF tests, `npm test` on a tree without generated `dist/`, `npm run typecheck` after route-tree generation, `npm run build`, `npx wrangler deploy --dry-run`, `npm ls`, and live `http://localhost:3000` pages. The already running local Start app was left running

## Acceptance criteria

| Criterion | Result | Evidence |
| --- | --- | --- |
| Given `origin/main` before this ticket, when `package.json` is inspected, then `@tanstack/react-start` is 1.168.0 and Vite is `^7.3.0` | met | `origin/main` `package.json` still declares Start `1.168.0` and Vite `^7.3.0`. The lockfile on `origin/main` has Start 1.168.0, Router 1.170.0, and Vite 7.3.1. |
| Given this ticket is implemented, when `package.json` and the lockfile are inspected, then `@tanstack/react-start` and `@tanstack/react-router` are the latest stable releases at that time, and they are not 1.168.0 solely because that release first provided `createCsrfMiddleware` | met | `package.json`, the lockfile, and `node_modules` declare Start 1.170.3 and Router 1.172.1. npm `latest` on 2026-12-24 is the same pair. Start 1.170.3 depends on Router 1.172.1. |
| Given Start 1.170.1 or a later stable that still requires Vite 8, when dependencies are inspected, then Vite satisfies `>=8.0.0` | met | `package.json` declares Vite `^8.4.6`. The lockfile and installed Vite are 8.4.6. Start 1.170.3 peers `vite >=8.0.0`. |
| Given the upgraded app, when the existing Start CSRF checks run, then same-origin mutating requests still succeed and cross-origin mutating requests still fail | met | Mutating storage routes still call `createCsrfMiddleware()`. Independent `tests/storage/storage-server-routes.test.ts` passed. Evidence `http/csrf-same-origin-allowed.txt` records 201 and `http/csrf-cross-origin-denied.txt` records 403 Forbidden. |
| Given this chore, when the change is inspected, then pull request 41 is unchanged, KH-11 is not rewritten, Vite+ is not adopted, and public hosting is not started | met | Diff does not touch PR 41, storage CSRF route files, `wrangler.jsonc`, hosting, or deploy scripts. Vite+ and Vitest browser mode are absent. `.github/dependabot.yml` is absent. CI still has no coverage gate. |
| Given the development loop, when the ticket is reviewed, then tests, evidence, and implicated docs are present | met | New scaffold tests cover the upgrade contract. Full suite passed 34 files / 450 tests on a clean tree. Evidence is under `evidence/KH-46/`. Implicated stack docs match the new versions. |

## Findings

- None

## Evidence notes

- Inspected `evidence/KH-46/README.md`, command logs, HTTP CSRF captures, `http/home.txt`, and screenshots of home, about, sign-in, and the dashboard after sign-in.
- Independent `npm view` on Node 24 confirmed latest stable Start 1.170.3, Router 1.172.1, ssr-query 1.167.4, and Vite 8.4.6. Cloudflare plugin `latest-1` is 1.72.4. Vitest `V4` is 4.1.12. Wrangler `latest` is 4.177.0.
- Independent targeted Vitest: 2 files, 22 tests passed (`upgrade-tanstack-start.test.ts` and `storage-server-routes.test.ts`).
- Independent `npm test` with leftover `dist/` present failed one pre-existing KH-029 assertion because `dist/server/wrangler.json` is a generated Wrangler redirect. After moving gitignored `dist/` aside, `npm test` passed 34 files / 450 tests, matching `commands/npm-test.txt`. CI checks out without `dist/`.
- Independent `npm run typecheck`: `tsc --noEmit` exited 0 after `node scripts/generate-route-tree.mjs`.
- Independent `npm run build` exited 0 on Vite 8.4.6. Independent `npx wrangler deploy --dry-run` exited 0 and did not deploy.
- Independent live checks: `GET /`, `/about`, and `/auth/signin` returned 200 on the already running app at `http://localhost:3000`. Unauthenticated storage POSTs returned 401 for both same-origin and cross-origin because session middleware runs first. Authenticated CSRF proof remains the existing unit test plus the implementer's HTTP captures.
- No secrets, `.dev.vars` values, cookies, or `.wrangler` state are stored under `evidence/KH-46/`. CSRF captures omit cookie values. The Vite build log mentions that `.dev.vars` was used and does not print secret values.
- No local ticket file. Search found `roadmap/plans/KH-46.md` and `evidence/KH-46/` for this key. `docs/` does not contain the Jira key. Retired `roadmap/todo`, `backlog`, `blocked`, `done`, and `in-progress` directories are absent.

## Checklist notes

- Ticket scope files: `.nvmrc`, `package.json`, `package-lock.json`, Start server-function validator renames, scaffold tests that still asserted Start 1.168.0, new `tests/scaffold/upgrade-tanstack-start.test.ts`, implicated `docs/`, `evidence/KH-46/`, and `roadmap/plans/KH-46.md`. No unrelated application, CI, Dependabot, hosting, or `wrangler.jsonc` changes.
- Related package bumps stay inside the plan: `@tanstack/react-router-ssr-query` 1.167.4, `@vitejs/plugin-react` 6.4.0, `@cloudflare/vite-plugin` 1.72.4, Vitest 4.1.12, Wrangler 4.177.0, and lockfile `@tanstack/react-query` 5.108.9 because ssr-query peers `@tanstack/react-query >=5.102.0`. Zod 3 nested pins on Start/Router plugin packages were removed so Start can resolve Zod 4. Miniflare keeps the nested Zod 3 pin.
- Node: `engines.node` is `>=22.12.0`, `.nvmrc` is `24`, CI remains Node 24. Node 20 is gone.
- Authorization stays on the server boundary. Server-function admin middleware is unchanged. Mutating storage routes still use `createCsrfMiddleware()`. New server work stays on the Start server boundary. `src/start.ts` remains absent.
- Jira KH-46 remains En curso. This review did not transition Jira, open a pull request, or mark Finalizado.

## Non-blocking observations

- Live Jira KH-46 still names the 2026-12-21 freeze of Start 1.170.1 and Router 1.171.0 in Scope and Prior decisions. The acceptance criteria and confirmed plan require latest stable at implementation time. The implementation used that later pair.
- The implementation is one commit. This review cannot observe a separate failing-test commit. The new tests exist, cover the planned happy path and failure cases, and pass.
- Plan branch name is `cursor/kh-46-upgrade-tanstack-start-6161`, which matches the checked-out branch. `.agents/git-flow.md` still names `feat/KH-<jira-key>-slug`. The confirmed plan records the cloud branch. This does not change ticket scope.
- `tests/scaffold/unify-tooling.test.ts` walks the whole repo for `wrangler.json*` and fails if a previous `vite build` left `dist/server/wrangler.json`. That walker predates this ticket. A clean checkout still passes.
- Evidence notes a hydration mismatch when the browser locale is English while the server defaults to Spanish. The same i18n detector is already on `origin/main`. Pages remained usable.
- Wrangler 4.177.0 declares `engines.node >=22.19.0`. The repo floor is Start's `>=22.12.0`, and local plus CI Node is 24, which satisfies both.
- Vite 8 prints a `configLoader: 'native'` warning for `__dirname` in `vite.config.ts` and `vitest.config.ts`. Build, tests, and typecheck still succeed. That warning is not in ticket scope.
