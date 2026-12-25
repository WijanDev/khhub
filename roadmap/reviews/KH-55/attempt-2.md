# Review — KH-55 attempt 2

- **Jira:** KH-55
- **Plan:** `roadmap/plans/KH-55.md`
- **Reviewer:** new agent for this attempt; did not implement the change and was not the attempt-1 reviewer
- **Result:** pass
- **Date:** 2026-12-25
- **Branch:** `cursor/kh-55-update-npm-deps-3c91`
- **Commit:** working tree uncommitted on top of `3f6a03f`
- **Jira status observed:** En curso. This review did not change Jira.

## Checked

- Live Jira KH-55 via `getJiraIssue`, the confirmed plan, and the attempt-1 review
- Complete uncommitted diff and untracked files against `3f6a03f`
- Ticket scope, acceptance criteria, tests, evidence, and implicated docs
- Node 26, dependency and lockfile versions, leftover audit, and out-of-scope guards
- Cloudflare plugin 2 config, local persistence, secret binding declarations, Worker build, and `cf deploy --dry-run`
- Better Auth 1.7.32 schema compatibility, migration `0004_account_id_token.sql`, and a live D1-backed auth request
- No local ticket file, Dependabot config, new audit job, KH-46 rollback, secret values, cookies, or committed local Cloudflare state

## Acceptance criteria

| Criterion | Result | Evidence |
| --- | --- | --- |
| Dependencies and lockfile are updated after KH-46 | met | `package.json`, `package-lock.json`, and independent `npm ls --depth=0` contain the confirmed majors and current-range updates. Node is 26 in `.nvmrc`, `engines`, and all workflows. Wrangler remains 4.177.0; Start remains 1.170.3 and Router 1.172.1. |
| KH-48 vulnerabilities are addressed by the update | met under the confirmed leftover-audit decision | Evidence and independent `npm audit --json` show 9 remaining findings: 0 critical, 5 high, 4 moderate. Better Auth is 1.7.32 and root Zod is 4.6.7. Remaining findings are nested Miniflare Zod 3 and drizzle-kit's nested esbuild; npm proposes incompatible downgrades through `--force`, which the confirmed plan forbids. |
| Do not redo KH-46 or replace KH-48 report-only work | met | Start/Router versions are unchanged from KH-46. The existing report-only `Dependency audit` job remains and no second audit job exists. Dependabot remains absent. |
| Tests, evidence, and implicated docs are present | met | Independent Node 26 checks passed: 35 files / 456 tests, typecheck, Worker build, and `npx cf deploy --dry-run`. Evidence includes before/after audit output, versions, build/typecheck/test logs, D1-backed auth HTTP proof, and screenshots. Docs match the implementation. |

## Attempt-1 findings

1. **Fixed — local persistence path.** `vite.config.ts` now sets `persistState: { path: '.wrangler/state' }`. Independent Wrangler inspection used `.wrangler/state/v3/d1`, found `user`, `session`, `account`, and `d1_migrations`, confirmed `account.id_token`, and listed migrations 0001–0004.
2. **Fixed — D1-backed auth evidence.** `evidence/KH-55/http/signin-unknown-user.txt` records a 401 `INVALID_EMAIL_OR_PASSWORD` response. The reviewer independently repeated the request against the running app and received the same 401 instead of the prior missing-table 500.
3. **Fixed — persistence docs.** `README.md`, `AGENTS.md`, `docs/docs.md`, `docs/stack/database.md`, `docs/stack/front.md`, and `docs/stack/infra.md` describe `.wrangler/state` and the plugin 2 `persistState` override.
4. **Fixed — frontend versions.** `docs/stack/front.md` now matches `package.json` for React / React DOM `^19.3.1`, TanStack Query `^5.108.9`, and Zustand `^5.1.1`, along with the other updated stack declarations.

## Findings

- None.

## Evidence notes

- Live Jira KH-55 remains En curso; KH-46 is linked and Finalizado.
- `cloudflare.config.ts` declares D1, KV, R2, text vars, and all `Env` secret keys with `bindings.secret()`. Generated `.cloudflare/output/v1/workers/default/worker.config.json` preserves those bindings as secret types without values.
- Independent `npm test` on Node 26.15.1: 35 files, 456 tests passed.
- Independent route-tree generation and `npm run typecheck`: passed.
- Independent `npm run build && npx cf deploy --dry-run`: passed; dry-run reported D1, KV, and R2 bindings and exited without deploying.
- Independent `npm outdated`: no direct updates reported.
- Evidence contains no `.dev.vars`, session cookies, secret values, or raw browser dumps. Local `.wrangler` and `.cloudflare` state remain ignored.
- The Vite `__dirname` native-config warning, chunk-size warning, and existing i18n hydration mismatch are non-blocking and outside this ticket's confirmed scope.
