# Review — KH-47 attempt 1

- **Jira:** KH-47
- **Plan:** `roadmap/plans/KH-47.md`
- **Reviewer:** new agent for this attempt; did not implement the change
- **Result:** pass
- **Date:** 2026-12-23
- **Branch:** `cursor/kh-47-worker-bundle-ci-801f`
- **Commit:** working tree on `bcb8efa062e996b7e40d5e71df0d69421c6a76fc` (same as `origin/main`; implementation is uncommitted)
- **Base:** `origin/main` at `bcb8efa062e996b7e40d5e71df0d69421c6a76fc`
- **Jira status observed:** En curso. This review did not change Jira.

## Checked

- Plan and confirmed Jira acceptance criteria
- Diff vs ticket scope
- Acceptance criteria
- Tests
- Evidence under `evidence/KH-47/`
- Docs match the code
- No local ticket file was added

Also inspected:

- Live Jira KH-47 via `getJiraIssue` (`cloudId` `97671d09-1e07-467f-ab58-8aea230d45dd`). Summary, Outcome, and Why match the plan. Status En curso. Comment count 0.
- Confirmed plan `roadmap/plans/KH-47.md`
- `git diff origin/main` plus uncommitted and untracked files on `cursor/kh-47-worker-bundle-ci-801f`
- `.github/workflows/ci.yml`, `tests/scaffold/worker-bundle-ci.test.ts`
- `docs/stack/testing.md`, `docs/stack/monorepo.md`, `docs/stack/infra.md`
- `.github/rulesets/development-shield.json` and `scripts/merge-policy.mjs` (unchanged vs `origin/main`)
- Independent `npm test` on a clean tree (28 files, 414 tests passed), `npx vitest run tests/scaffold/worker-bundle-ci.test.ts` (4 passed), `npm run typecheck` (exit 0), and `npx wrangler deploy --dry-run` after the existing Vite output (exit 0, redirected `dist/server/wrangler.json`, D1/KV/R2 bindings, `--dry-run: exiting now.`)

## Acceptance criteria

| Criterion | Result | Evidence |
| --- | --- | --- |
| Given a push to `main` or a pull request, when CI runs, then a job builds the Cloudflare Worker bundle with `npm run build` / `vite build` | met | `.github/workflows/ci.yml` already triggers on `push` to `main` and on `pull_request`. New job `worker-bundle` (`name: Worker bundle`) runs `npm ci --ignore-scripts`, then `npm run build`. Root `package.json` `build` is `vite build`. `vite.config.ts` uses `@cloudflare/vite-plugin`. |
| Given that Vite build succeeded, when the same job continues, then Wrangler validates the Worker bundle with `wrangler deploy --dry-run` and does not deploy | met | Same job then runs `npx wrangler deploy --dry-run`. No `CLOUDFLARE_API_TOKEN`. Independent dry-run used redirected `dist/server/wrangler.json` and exited without deploying. |
| Given the Worker bundle build fails, when CI finishes, then that job fails and the pull request check fails | met | Both steps are ordinary `run` steps with no `continue-on-error`. A failed `npm run build` or Wrangler dry-run fails the `Worker bundle` job, which fails that pull request check. Evidence `commands/wrangler-without-vite-build.txt` shows Wrangler dry-run exits 1 without the Vite build. |
| Given the CI workflow, when it is inspected, then it does not run a standalone Node server build | met | Workflow has no `node dist`, `node .output`, `npm start`, or Nitro server start. The new job is Vite then Wrangler dry-run. |
| Given KH-27, when this change is inspected, then lint is still absent and KH-27 work is not included | met | No ESLint install, no `eslint.config.*`, CI has no `eslint` step. Diff does not touch README, leftover-file cleanup, or Node-version alignment. `docs/stack/testing.md` still says CI does **not** run lint. |
| Given GitHub admin settings, when this change lands, then required checks and the live ruleset are unchanged | met | `.github/rulesets/development-shield.json` and `scripts/merge-policy.mjs` are unchanged. Required checks remain `Run Tests & Coverage`, `SonarCloud Code Analysis`, `Typecheck`, and `No failing reviews`. `Worker bundle` is not added as a required check. |

## Findings

- None

## Evidence notes

- Inspected `evidence/KH-47/README.md` and `commands/npm-test.txt`, `npm-typecheck.txt`, `vite-build.txt`, `wrangler-dry-run.txt`, `wrangler-without-vite-build.txt`.
- Independent clean-tree `npm test`: 28 files, 414 tests passed, including `tests/scaffold/worker-bundle-ci.test.ts` (4 tests).
- Independent `npx wrangler deploy --dry-run` after the local Vite output: redirected config `dist/server/wrangler.json`, bindings `CACHE`, `DB`, and `STORAGE`, then `--dry-run: exiting now.`
- Evidence `vite-build.txt` is truncated with `...` after the client and server Vite builds. The Wrangler dry-run transcript is the stronger proof that the Worker bundle exists and validates.
- No GitHub Actions run is in evidence. The plan asked for green tests, local Vite Worker build output, Wrangler dry-run output, and the CI workflow text. Those artifacts are present. A pull request was not required for this review.
- No secrets, `.dev.vars`, cookies, or `.wrangler` state are stored under `evidence/KH-47/`. Wrangler dry-run lists local placeholder bindings and public development vars only.
- No local ticket file. Search found only `roadmap/plans/KH-47.md` for this key. `docs/use-cases/` was not changed.

## Checklist notes

- Ticket scope files: `.github/workflows/ci.yml`, `tests/scaffold/worker-bundle-ci.test.ts`, `docs/stack/testing.md`, `docs/stack/monorepo.md`, `docs/stack/infra.md`, `evidence/KH-47/`, and `roadmap/plans/KH-47.md`. No unrelated application, lockfile, ruleset, or README changes.
- Workflow files are a sensitive path (`.github/CODEOWNERS` and `scripts/merge-policy.mjs`). That is expected. This review does not require a required-check or GitHub admin change.
- Authorization and Start server boundary: not in scope. No `src/` change.
- Jira KH-47 remains En curso. This review did not transition Jira, open a pull request, or mark Finalizado.

## Non-blocking observations

- The implementation is still uncommitted on `cursor/kh-47-worker-bundle-ci-801f`. This review inspected the working tree, as assigned.
- `docs/stack/monorepo.md` still says “Lint, CI typecheck, and leftover-file cleanup stay on later tooling work.” That sentence was already on `origin/main`. The CI table row in the same file now correctly names typecheck and the Worker bundle job. Lint leftover work stays on KH-27.
- `tests/scaffold/unify-tooling.test.ts` walks the filesystem for `wrangler.json*` and does not skip gitignored `dist/`. With leftover `dist/server/wrangler.json` present, `npm test` failed that one assertion. After moving `dist/` aside, the same suite passed 414 tests. CI test jobs check out a clean tree, so this does not fail the new Worker bundle contract. The brittleness predates KH-47.
- Plan branch name is `cursor/kh-47-worker-bundle-ci-801f`, which matches the checked-out branch. `.agents/git-flow.md` still names `feat/KH-<jira-key>-slug`. The confirmed plan records the cloud branch. This does not change ticket scope.
