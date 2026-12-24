# Review — KH-57 attempt 1

- **Jira:** KH-57
- **Plan:** `roadmap/plans/KH-57.md`
- **Reviewer:** new agent for this attempt; did not implement the change
- **Result:** pass
- **Date:** 2026-12-24
- **Branch:** `cursor/kh-57-auto-merge-token-baf4`
- **Commit:** `408e499ab5d419c9bd985cece83e3ff92c1439c9`
- **Base:** `origin/main` at `3f6a03f9fec961f5edf516040fdc41af0645e5ec`
- **Jira status observed:** En curso. This review did not change Jira.

## Checked

- Plan and confirmed Jira acceptance criteria
- Diff vs ticket scope
- Acceptance criteria
- Tests
- Evidence under `evidence/KH-57/`
- Docs match the code
- No local ticket file was added

Also inspected:

- Live Jira KH-57 via `getJiraIssue` (`cloudId` `97671d09-1e07-467f-ab58-8aea230d45dd`). Summary, outcome, scope, constraints, and Given/When/Then items match the plan. Status En curso. Comment count 0. Updated `2026-12-24T19:57+0100`. Not Finalizado.
- Live Jira KH-34 and KH-53 via `getJiraIssue`. Both Finalizado.
- Confirmed plan `roadmap/plans/KH-57.md`
- `git diff origin/main...HEAD` on `cursor/kh-57-auto-merge-token-baf4` (working tree clean before this review file)
- `.github/workflows/auto-merge.yml`, `scripts/enable-auto-merge.mjs`, and `tests/scaffold/auto-merge-token.test.ts`
- `.agents/git-flow.md`, `docs/features/release-notes.md`, `docs/stack/testing.md`, and `docs/stack/monorepo.md`
- `.github/workflows/ci.yml`, `.github/workflows/release-notes.yml`, `.github/rulesets/development-shield.json`, `scripts/merge-policy.mjs`, and `.github/CODEOWNERS` (merge-policy gates unchanged vs `origin/main`)
- Official GitHub docs: `GITHUB_TOKEN` events do not start `pull_request` `closed` or `push` workflow runs; the documented workaround is a GitHub App installation token or a personal access token. `gh` uses `GH_TOKEN` before `GITHUB_TOKEN`.
- Independent `npx vitest run tests/scaffold/auto-merge-token.test.ts` (4 passed), `npm test` (35 files, 454 tests passed), and `npm run typecheck` after `node scripts/generate-route-tree.mjs` (exit 0)
- Independent missing-token runs of `scripts/enable-auto-merge.mjs` with empty and unset `GH_TOKEN`, and the workflow missing-secret shell step
- Live GitHub releases and tags on `WijanDev/khhub`: `notes-pr-59` exists; `notes-pr-60` returns 404

## Acceptance criteria

| Criterion | Result | Evidence |
| --- | --- | --- |
| Given a low or medium risk pull request, when the Auto-merge workflow queues the merge, then it authenticates with the repository secret `AUTO_MERGE_TOKEN` and does not use `github.token` or `GITHUB_TOKEN` | met | `.github/workflows/auto-merge.yml` sets `GH_TOKEN` to `${{ secrets.AUTO_MERGE_TOKEN }}`. The workflow file contains no `github.token`. `scripts/enable-auto-merge.mjs` calls `gh`, which prefers `GH_TOKEN`. Independent happy-path test passed. |
| Given `AUTO_MERGE_TOKEN` is missing or empty, when the Auto-merge workflow runs, then the job fails with a clear error that names the missing secret and does not fall back to `GITHUB_TOKEN` | met | The first workflow step fails with `AUTO_MERGE_TOKEN repository secret is missing` and `exit 1`. Independent run of that step with an empty value exited 1. The merge script exits 1 with `AUTO_MERGE_TOKEN is required. Refusing to fall back to GITHUB_TOKEN.` when `GH_TOKEN` is empty or unset, even if `GITHUB_TOKEN` is set. |
| Given this change, when the workflow, scripts, docs, and pull request are inspected, then no token value is present | met | Diff, workflow, script, docs, plan, and `evidence/KH-57/` contain the secret name only. No `ghp_`, `github_pat_`, or private-key material. This review happens before the pull request exists. |
| Given a later auto-merge that used `AUTO_MERGE_TOKEN`, when that merge lands on `main`, then GitHub can start Release notes, CI on `main`, and Sonar on `main` the same way a human merge does | met | Queueing the merge with a repository secret token is GitHub's documented way to make `pull_request` `closed` and `push` workflows start. Release notes still run on `pull_request` `closed` against `main`. CI and Sonar still run on `push` to `main`. Creating the secret is out of scope, so live post-merge proof waits for that human admin step and a later auto-merge. |
| Given PR 60, when this ticket is implemented, then `notes-pr-60` is not published by this change | met | Diff does not publish a release. Live GitHub has tag and release `notes-pr-59` only. `notes-pr-60` is 404. |
| Given the development loop, when the ticket is reviewed, then tests, evidence, and implicated docs are present | met | `tests/scaffold/auto-merge-token.test.ts`, `evidence/KH-57/`, and the planned docs are in the diff. Independent tests and typecheck passed. |

## Findings

- None

## Evidence notes

- Inspected `evidence/KH-57/README.md` and `commands/npm-test.txt`, `kh-57-tests.txt`, `npm-typecheck.txt`, `missing-token.txt`, `auto-merge-workflow.txt`, and `jira-kh-57-status.txt`.
- Independent targeted Vitest: 1 file, 4 tests passed.
- Independent `npm test`: 35 files, 454 tests passed, matching `commands/npm-test.txt`.
- Independent `npm run typecheck`: `tsc --noEmit` exited 0 after `node scripts/generate-route-tree.mjs`. Evidence `commands/npm-typecheck.txt` shows the same command header and an `EXIT:0` line.
- Independent missing-token script runs matched `commands/missing-token.txt`: exit 1, message names `AUTO_MERGE_TOKEN`, and the planted `GITHUB_TOKEN` value is not used.
- Independent missing-secret workflow step printed the workflow error and exited 1.
- `commands/auto-merge-workflow.txt` matches the current workflow file and contains no secret value.
- Independent Jira KH-57 read matches `commands/jira-kh-57-status.txt`: En curso, not Finalizado.
- Plan expected green tests, the workflow contract, and the Jira read of KH-57 after En curso. Those artifacts are present.
- Live proof that a later auto-merge starts Release notes, CI on `main`, and Sonar on `main` is not in evidence. Creating `AUTO_MERGE_TOKEN` is out of scope, and this review happens before the pull request. The credential change is the mechanism that makes those later runs possible.
- No secrets, `.dev.vars`, cookies, or `.wrangler` state are stored under `evidence/KH-57/`.
- No local ticket file. Search found `roadmap/plans/KH-57.md` and `evidence/KH-57/` for this key. `docs/use-cases/` was not changed. `docs/` does not contain the KH-57 key. Retired `roadmap/todo`, `backlog`, `blocked`, `done`, and `in-progress` directories are absent.

## Checklist notes

- Ticket scope files: `.github/workflows/auto-merge.yml`, `scripts/enable-auto-merge.mjs`, `tests/scaffold/auto-merge-token.test.ts`, `.agents/git-flow.md`, `docs/features/release-notes.md`, `docs/stack/testing.md`, `docs/stack/monorepo.md`, `evidence/KH-57/`, and `roadmap/plans/KH-57.md`. No unrelated application, lockfile, CI, release-notes workflow, ruleset, merge-policy, or README changes.
- Merge-policy gates are unchanged. `scripts/merge-policy.mjs`, `.github/rulesets/development-shield.json`, and `.github/CODEOWNERS` are not in the diff. The workflow still runs `node scripts/enable-auto-merge.mjs`.
- Workflow `GITHUB_TOKEN` permissions are now `contents: read`. The merge is queued with `AUTO_MERGE_TOKEN`, so the job token no longer needs Contents write or Pull requests write.
- `.github/workflows/`, `.agents/`, and `scripts/enable-auto-merge.mjs` are CODEOWNERS paths. This pull request waits for a human merge. This review did not merge, open a pull request, create the GitHub secret, or publish `notes-pr-60`.
- Authorization and Start server boundary: not in scope. No `src/` change.
- Jira KH-57 remains En curso. This review did not transition Jira or mark Finalizado.

## Non-blocking observations

- The implementation is one commit. This review cannot observe a separate failing-test commit. The new tests exist, cover the planned happy path and missing-secret failure, and pass.
- Plan branch name is `cursor/kh-57-auto-merge-token-baf4`, which matches the checked-out branch. `.agents/git-flow.md` still names `feat/KH-<jira-key>-slug`. The confirmed plan records the cloud branch. This does not change ticket scope.
- Docs name `AUTO_MERGE_TOKEN` and the missing-secret failure. They do not list fine-grained PAT scopes. The confirmed plan records Contents read and write, Pull requests read and write, and Metadata read as the human admin step. Creating the secret stays out of scope.
- After this change lands, Auto-merge fails closed until a human stores `AUTO_MERGE_TOKEN`. That matches the acceptance criterion that forbids falling back to `GITHUB_TOKEN`.
- `gh secret list` returned HTTP 403 for this integration, so this review could not list repository secret names. The ticket forbids creating the secret, and the diff does not add a secret value.
