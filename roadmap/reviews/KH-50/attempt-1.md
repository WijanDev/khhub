# Review — KH-50 attempt 1

- **Jira:** KH-50
- **Plan:** `roadmap/plans/KH-50.md`
- **Reviewer:** new agent for this attempt; did not implement the change
- **Result:** pass
- **Date:** 2026-12-23
- **Branch:** `cursor/kh-50-jira-key-check-b2c1`
- **Commit:** `930859ccd3c94f9f6b140308eeaa0faee4ec256a`
- **Base:** `origin/main` at `92a660a20f74cdcad87ae35fcebf256e203cb6dd`
- **Jira status observed:** En curso. This review did not change Jira.

## Checked

- Plan and confirmed Jira acceptance criteria
- Diff vs ticket scope
- Acceptance criteria
- Tests
- Evidence under `evidence/KH-50/`
- Docs match the code
- No local ticket file was added

Also inspected:

- Live Jira KH-50 via `getJiraIssue` (`cloudId` `97671d09-1e07-467f-ab58-8aea230d45dd`). Summary, Outcome, and Why match the plan. Status En curso. Comment count 0. Development panel shows one merged GitHub pull request with last update `2026-12-23T13:19:38.000+0100`.
- Confirmed plan `roadmap/plans/KH-50.md`
- `git diff origin/main...HEAD` on `cursor/kh-50-jira-key-check-b2c1` (working tree clean before this review file)
- `.github/workflows/jira-key.yml`, `scripts/check-jira-key.mjs`, `tests/scaffold/jira-key-check.test.ts`, and `tests/scaffold/jira-status-automation.test.ts`
- `docs/features/jira-status-automation.md`, `docs/stack/testing.md`, `docs/stack/monorepo.md`, and `.agents/git-flow.md`
- `.github/rulesets/development-shield.json`, `.github/workflows/ci.yml`, `.github/workflows/auto-merge.yml`, `.github/workflows/review-gate.yml`, and `scripts/merge-policy.mjs` (unchanged vs `origin/main`)
- Live GitHub repository `WijanDev/khhub`: workflows on `main` remain `CI`, `Auto-merge`, and `Review gate`. Ruleset `Development shield` still requires `Run Tests & Coverage`, `SonarCloud Code Analysis`, `Typecheck`, and `No failing reviews`. Auto-merge stays allowed. Dependabot security updates stay `disabled`.
- Official GitHub Actions docs: default `pull_request` types are `opened`, `synchronize`, and `reopened`; title edits need `edited`. `actions/checkout` with `fetch-depth: 0` fetches full history.
- Independent `npx vitest run tests/scaffold/jira-key-check.test.ts tests/scaffold/jira-status-automation.test.ts` (16 passed), `npm test` (31 files, 431 tests passed), and `npm run typecheck` after `node scripts/generate-route-tree.mjs` (exit 0)
- Independent CLI runs of `node scripts/check-jira-key.mjs` against this branch and against a temporary git repo for a missing commit key, a merge commit without a key, and a bad SHA

## Acceptance criteria

| Criterion | Result | Evidence |
| --- | --- | --- |
| Given a pull request whose title contains an unpadded `KH-N` key and whose non-merge commits each contain an unpadded `KH-N` key, when the check runs, then it passes | met | `checkJiraKey` happy-path test. Independent CLI on this branch with title `KH-50 — Require the Jira key in the PR title and commit message` exited 0. Both branch commits contain `KH-50`. |
| Given a pull request title with no Jira key, when the check runs, then it fails | met | Unit test and independent CLI: title `Require the Jira key in the PR title and commit message` printed `The pull request title has no unpadded Jira key (KH-N).` and exited 1. |
| Given a non-merge commit message with no Jira key, when the check runs, then it fails | met | Unit test. Independent git CLI in a temporary repo: commit `missing key commit` printed `A commit message has no unpadded Jira key (KH-N): missing key commit` and exited 1. |
| Given a padded key such as `KH-021`, when the check runs, then it fails | met | `hasUnpaddedJiraKey('KH-021 — padded id')` is false. Independent CLI with title `KH-021 — padded` exited 1. Lowercase `kh-50` also exited 1. |
| Given GitHub Free, when this change lands, then the repository does not add autolink | met | Diff adds `.github/workflows/jira-key.yml` and `scripts/check-jira-key.mjs`. No autolink config, Smart Commit wiring, or GitHub for Atlassian reinstall. Docs call this a check, not an autolink. |
| Given GitHub admin settings, when this change lands, then required checks and the live ruleset are unchanged | met | Ruleset file, auto-merge workflow, and merge policy are unchanged. Live required checks remain the four existing names. `Jira key` is not in the live ruleset. |
| Jira outcome: a GitHub check fails when the pull request title or the commit message has no Jira key | met | Workflow `Jira key` runs `node scripts/check-jira-key.mjs` on `opened`, `synchronize`, `reopened`, `edited`, and `ready_for_review`. The checker fails a missing title key or a missing non-merge commit key. |

## Findings

- None

## Evidence notes

- Inspected `evidence/KH-50/README.md` and `commands/npm-test.txt`, `kh-50-tests.txt`, `npm-typecheck.txt`, `checker-samples.txt`, `git-check.txt`, `workflow.txt`, and `jira-kh-50-status.txt`.
- Independent targeted Vitest: 2 files, 16 tests passed (`jira-key-check.test.ts` 8, `jira-status-automation.test.ts` 8).
- Independent `npm test`: 31 files, 431 tests passed, matching `commands/npm-test.txt`.
- Independent `npm run typecheck`: `tsc --noEmit` exited 0. Evidence `commands/npm-typecheck.txt` shows the same command header and omits an exit line; the independent run is the exit-code proof.
- Independent Jira KH-50 read matches `commands/jira-kh-50-status.txt`: En curso, not Finalizado.
- `commands/git-check.txt` recorded `HEAD_SHA=6fde338e3f85005913456f91fd5cfd7f6bf063cb`. Current HEAD is `930859c`, which also contains `KH-50`. Independent CLI on current HEAD still passed with a keyed title and failed with a missing title key.
- `commands/checker-samples.txt` proves the in-memory checker. Independent git CLI also failed a commit with no key and skipped a merge commit with no key.
- No live GitHub Actions run of `Jira key` is in evidence. The confirmed plan expected green tests, local checker output, and the workflow text. Those artifacts are present. The workflow is not on `main` yet. A pull request was not required for this review.
- Autolink listing (`GET /repos/WijanDev/khhub/autolinks`) and classic branch protection returned HTTP 403. The live ruleset read succeeded and does not include `Jira key`.
- No secrets, `.dev.vars`, cookies, or `.wrangler` state are stored under `evidence/KH-50/`.
- No local ticket file. Search found `roadmap/plans/KH-50.md` and `evidence/KH-50/` for this key. `docs/use-cases/` was not changed.

## Checklist notes

- Ticket scope files: `.agents/git-flow.md`, `.github/workflows/jira-key.yml`, `docs/features/jira-status-automation.md`, `docs/stack/monorepo.md`, `docs/stack/testing.md`, `scripts/check-jira-key.mjs`, `tests/scaffold/jira-key-check.test.ts`, `tests/scaffold/jira-status-automation.test.ts`, `evidence/KH-50/`, and `roadmap/plans/KH-50.md`. No unrelated application, lockfile, ruleset, or README changes.
- Workflow files are a sensitive path. `.github/CODEOWNERS` names `/.github/workflows/`. This pull request waits for a human merge. This review did not merge.
- The check inspects non-merge commits, matching the confirmed plan. GitHub merge commits from updating a branch often have no Jira key.
- `Jira key` is not a required status check. That matches the plan: KH-34 can require it later; this ticket does not change GitHub admin settings.
- Authorization and Start server boundary: not in scope. No `src/` change.
- Jira KH-50 remains En curso. This review did not transition Jira, open a pull request, or mark Finalizado.

## Non-blocking observations

- Live Jira KH-50 description records Outcome and Why. The Given/When/Then items live on the confirmed plan. The implementation matches both.
- `docs/features/jira-status-automation.md` still says GitHub for Atlassian links a work item when the unpadded key is present, and also says GitHub Free does not autolink. The KH-50 section correctly describes the failing check.
- Plan branch name is `cursor/kh-50-jira-key-check-b2c1`, which matches the checked-out branch. `.agents/git-flow.md` still names `feat/KH-<jira-key>-slug`. The confirmed plan records the cloud branch. This does not change ticket scope.
- The Jira development panel timestamp `2026-12-23T13:19:38.000+0100` is earlier than this implementation. That link is existing development data, not a KH-50 `Jira key` check run.
