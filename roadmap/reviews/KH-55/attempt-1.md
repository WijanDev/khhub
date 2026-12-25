# Review — KH-55 attempt 1

- **Jira:** KH-55
- **Plan:** `roadmap/plans/KH-55.md`
- **Reviewer:** new agent for this attempt; did not implement the change
- **Result:** fail
- **Date:** 2026-12-25
- **Branch:** `cursor/kh-55-update-npm-deps-3c91`
- **Commit:** working tree uncommitted on top of `3f6a03f` (`KH-46 — Upgrade TanStack Start to the latest stable version (#60)`)
- **Base:** `origin/main` at `3f6a03f`
- **Jira status observed:** En curso. This review did not change Jira.

## Checked

- Plan and confirmed Jira acceptance criteria
- Diff vs ticket scope
- Acceptance criteria
- Tests
- Evidence under `evidence/KH-55/`
- Docs match the code
- No local ticket file was added

Also inspected:

- Live Jira KH-55 via `getJiraIssue` (`cloudId` `97671d09-1e07-467f-ab58-8aea230d45dd`). Summary, Outcome, Scope, and Given/When/Then acceptance criteria match the original ticket. Status En curso. Comment count 0. Updated `2026-12-25T13:19+0100`. Not Finalizado. Blocked by KH-46, which is Finalizado. Confirmed plan decisions from 2026-12-25: Node 26 Active LTS; confirmed majors; compatible audit fixes without `--force` and without requiring audit zero; Zod override raised; Better Auth 1.7.32; Wrangler stays on stable 4.x; no new CI npm audit job; Dependabot stays off.
- Confirmed plan `roadmap/plans/KH-55.md`
- Uncommitted `git status`, `git diff`, and untracked files on `cursor/kh-55-update-npm-deps-3c91`
- `package.json`, lockfile versions, `.nvmrc`, CI workflows, `cloudflare.config.ts`, `wrangler.jsonc`, `src/server/db/schema.ts`, `migrations/0004_account_id_token.sql`, `tsconfig.json`, and `tests/scaffold/update-npm-dependencies.test.ts`
- Plugin 2 persist default in `@cloudflare/vite-plugin` 2.2.3: `.cloudflare/state`
- Local D1 files under `.wrangler/state` and `.cloudflare/state`
- Independent Node 26.15.1 checks: `npm test`, targeted auth/schema/storage/scaffold tests, `npm run typecheck` after route-tree generation, `npm audit`, `npm ls`, live `http://localhost:3000` pages, unauthenticated `GET /api/auth/get-session`, and `POST /api/auth/sign-in/email`. The already running local Start app was left running
- Out of scope: KH-46 Start bump, KH-48 report-only replacement, Dependabot, new CI npm audit job, Vite+, public hosting, merge

## Acceptance criteria

| Criterion | Result | Evidence |
| --- | --- | --- |
| Given KH-46 is done, when this ticket is implemented, then npm dependencies and the lockfile are updated | met | `package.json` and the lockfile declare the confirmed majors and current-range updates. Independent `npm ls` shows Better Auth 1.7.32, Zod 4.6.7, plugin 2.2.3, workers-types 5.20261223.1, Vitest 5.1.2, TypeScript 7.1.2, i18next 27.2.17, jsdom 31.3.0, lucide-react 1.96.0, mailgun.js 14.1.2, react-i18next 18.0.5, Wrangler 4.177.0, Start 1.170.3, Router 1.172.1. |
| Given the KH-48 audit on PR #54 reported 56 findings, 10 of them critical, when this ticket is implemented, then those reported vulnerabilities are addressed by the dependency and lockfile update | met with leftover findings allowed | Confirmed plan records the post-KH-46 baseline of 30 findings, 1 critical, and allows leftover findings after compatible fixes. Independent `npm audit` reports 9 leftover findings: 0 critical, 5 high, 4 moderate. Nested Miniflare Zod 3 and drizzle-kit nested esbuild remain. `--force` was not used. |
| Given this ticket, when the change is inspected, then it does not redo the KH-46 TanStack Start bump and it does not replace the KH-48 report-only work | met | Start stays `1.170.3` and Router stays `1.172.1`. Existing CI `Dependency audit` job remains. No second audit job. `.github/dependabot.yml` is absent. |
| Given the development loop, when the ticket is reviewed, then tests, evidence, and implicated docs are present | not met | Tests and an evidence folder exist, and several stack docs were updated. Local Start D1 is split from `npm run db:migrate`, so auth queries fail. Evidence `GET /api/auth/get-session` returning `null` does not prove the migrated database. Docs still say local D1/KV/R2 live in `.wrangler/state`. `docs/stack/front.md` still lists React `^19.2.3`, Query `^5.90.16`, and Zustand `^5.1.0`. |

## Findings

1. **Local Start D1 is no longer the database that `npm run db:migrate` updates.** `@cloudflare/vite-plugin` 2.2.3 persists Miniflare state under `.cloudflare/state` by default (`getPersistenceRoot` in `node_modules/@cloudflare/vite-plugin/dist/websockets-CnotmMjD.mjs`). `package.json` `db:migrate` is still `wrangler d1 migrations apply khhub-start-db --local`, which writes `.wrangler/state`. `vite.config.ts` does not set `persistState`. `drizzle.config.ts` still reads `.wrangler/state/v3/d1/`. Independent inspection: `.wrangler` D1 has `user`, `account.id_token`, and migrations `0001`–`0004`. The running plugin 2 Worker created `.cloudflare/state/v3/d1/.../534ed23f84a9f4608f62cd2e26ff1cd0ff9e0fa9dc5b331caeb066f079f21e53.sqlite` with no tables. Independent `POST /api/auth/sign-in/email` on the already running app at `http://localhost:3000` returned **500**. Dev-server log: `D1_ERROR: no such table: user`. Expected fix: make the Start Worker and `db:migrate` share one local persist path, apply `migrations/` including `0004_account_id_token.sql` to the database the app actually opens, keep `wrangler.jsonc` for D1 migrations, and prove a D1-backed auth request succeeds. Compatible options include `cloudflare({ persistState: { path: '.wrangler/state' } })` so the existing Wrangler migrate path stays valid, or changing migrate/studio persist to `.cloudflare/state` and documenting that path. Do not leave the two stores split.

2. **Evidence does not prove Better Auth 1.7 or the `id_token` migration against the live Worker database.** `evidence/KH-55/README.md`, `http/auth-session.txt`, and `screenshots/get-session.png` record unauthenticated `GET /api/auth/get-session` as 200 `null`. That request does not query `user` or `account`. Independent sign-in against the same running app failed because the Worker D1 has no `user` table. Expected fix: after the persist-path fix, capture a D1-backed auth proof such as failed sign-in against a migrated database, or a successful session read that actually hits D1. Keep secrets, cookies, and `.dev.vars` out of evidence.

3. **Docs still describe the pre-plugin-2 persist path.** `docs/docs.md`, `docs/stack/database.md`, `docs/stack/infra.md`, `README.md`, and `AGENTS.md` still say local D1, KV, and R2 live in root `.wrangler/state`. The running plugin 2 app persists under `.cloudflare/state`. Expected fix: after the persist path is unified, update those files so they name the path the Worker and `db:migrate` actually use.

4. **`docs/stack/front.md` declared versions do not match `package.json`.** The table still lists React / React DOM `^19.2.3`, TanStack Query `^5.90.16`, and Zustand `^5.1.0`. `package.json` declares React and React DOM `^19.3.1`, Query `^5.108.9`, and Zustand `^5.1.1`. Expected fix: update those declared versions in `docs/stack/front.md`.

## Evidence notes

- Inspected `evidence/KH-55/README.md`, command logs, HTTP captures, and screenshots of home, about, sign-in, sign-up, and unauthenticated get-session.
- Evidence `commands/npm-audit-before.json` records 30 findings: 1 critical, 19 high, 10 moderate. Evidence `commands/npm-audit-after.json` and independent `npm audit` record 9 leftover findings: 0 critical, 5 high, 4 moderate. `commands/npm-outdated.txt` is empty, which matches independent `npm outdated` with no remaining direct updates.
- Independent `npm test` on Node 26.15.1: 35 files, 456 tests passed. Independent targeted run of KH-55 scaffold, Worker bundle CI, auth, schema, and storage CSRF tests: 5 files, 92 tests passed. Independent `npm run typecheck` exited 0 after route-tree generation.
- Independent live checks: `GET /`, `/about`, and `/auth/signin` returned 200. Unauthenticated `GET /api/auth/get-session` returned 200 `null`. `POST /api/auth/sign-in/email` returned 500 because plugin 2 D1 has no `user` table. Home still renders `Hello from KH Hub!`. Screenshots show English UI; the implementer already noted the existing Spanish/English hydration mismatch.
- No browser click-through tools were available in this review. HTTP plus the failed D1 sign-in were the live checks. The local app was left running.
- No secrets, `.dev.vars` values, cookies, or committed `.wrangler` / `.cloudflare` state are stored under `evidence/KH-55/`.
- No local ticket file. Search found `roadmap/plans/KH-55.md` and `evidence/KH-55/` for this key. `docs/` does not contain the Jira key.

## Checklist notes

- Ticket-scope files include dependency and lockfile updates, Node 26 in `.nvmrc` / CI / `engines`, `cloudflare.config.ts`, `.gitignore` `.cloudflare/`, TypeScript 7 `baseUrl` removal, Better Auth `account.idToken` plus `migrations/0004_account_id_token.sql`, Worker bundle CI `npx cf deploy --dry-run`, tests, evidence, and implicated docs. `cf` `^1.4.0` is a plugin 2 companion. Start and Router were not rolled back. Dependabot files are absent. The existing `Dependency audit` job remains.
- Node: `.nvmrc` is `26`, CI uses Node 26, `engines.node` is `>=26.0.0`. Wrangler remains `^4.177.0` / lockfile 4.177.0.
- Authorization stays on the server boundary. Auth source files were not rewritten. New server work stays on the Start server boundary. The persist-path split is a local runtime defect, not a UI-guard change.
- Sensitive merge paths touched: `.github/workflows/**`, `src/server/db/schema.ts`, and `migrations/`. This review did not open a pull request or merge.
- Jira KH-55 remains En curso. This review did not transition Jira or mark Finalizado.
- Plan evidence asked for `npx wrangler deploy --dry-run`. Confirmed implementation uses `npx cf deploy --dry-run` because plugin 2 requires `cloudflare.config.ts`. Evidence `commands/cf-dry-run.txt` shows D1/KV/R2 bindings and `--dry-run: exiting now.` That substitution is accepted. The persist-path split is not.

## Non-blocking observations

- Live Jira KH-55 still names the stale KH-48 count of 56 findings and 10 critical. The confirmed plan records the post-KH-46 baseline and leftover-audit rule. The implementation followed the confirmed plan on audit counts.
- The implementation is uncommitted. This review cannot observe a separate failing-test commit. New scaffold tests exist and pass.
- Plan branch name is `cursor/kh-55-update-npm-deps-3c91`, which matches the checked-out branch. `.agents/git-flow.md` still names `feat/KH-<jira-key>-slug`.
- Better Auth 1.7 logs that `disableOriginCheck: true` currently also disables CSRF checks. Existing Start storage CSRF tests still passed. That warning is from the Better Auth bump and is not the persist-path failure.
- Vite 8 still prints a `configLoader: 'native'` warning for `__dirname`. Tests, typecheck, and the implementer's plugin 2 build still succeed.
- `tsconfig.json` includes `.cloudflare/types`. Independent typecheck passed on this tree, where those generated types exist. CI typecheck does not run the plugin first. That include did not fail this review's typecheck.
