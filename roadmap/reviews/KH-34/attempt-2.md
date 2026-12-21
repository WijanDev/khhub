# Review — KH-34 attempt 2

- **Jira:** KH-34
- **Plan:** `roadmap/plans/KH-34.md`
- **Reviewer:** new agent for this attempt
- **Result:** pass
- **Date:** 2026-12-21

## Checked

- Plan and confirmed Jira acceptance criteria
- Diff vs ticket scope
- Acceptance criteria
- Tests
- Evidence under `evidence/KH-34/`
- Docs match the code
- No local ticket file was added
- Attempt 1 findings, rechecked against `cd20922` rather than the implementer's summary

## Findings

- None

## Evidence notes

- Jira KH-34 is `En curso`, type Tarea, summary `KH-110 — Enable GitHub auto-merge behind required gates`. The description is still the stub that points at the retired roadmap file. The contract used here is that file's outcome, as quoted in `roadmap/plans/KH-34.md`. KH-13 is `Finalizado`. KH-32 is `Por hacer`. `REQUIRED_CHECKS` is `Run Tests & Coverage`, `SonarCloud Code Analysis`, `Typecheck`, and `No failing reviews`, with no evidence job.
- HEAD is `cd2092299dc7c5d8198b13e0b9b5f92246b6c661`, two commits ahead of `origin/main` (`1214781`, `cd20922`). `git diff origin/main...HEAD` is 31 files. Scope stays on the ruleset, CODEOWNERS, workflows, merge scripts, the typecheck job, agent and docs merge text, the plan, tests, and evidence. `tests/scaffold/unify-tooling.test.ts` only tracks the new typecheck job. No local ticket file, `.dev.vars`, or secret value is in the diff. The only untracked path is `roadmap/reviews/KH-34/`, which holds the review attempts.
- Attempt 1 finding 1 is fixed. `hasFailingReview` in `scripts/merge-policy.mjs` ignores `PENDING` and `COMMENTED`. It keeps the newest `APPROVED`, `CHANGES_REQUESTED`, or `DISMISSED` review per user and still fails while that state is `CHANGES_REQUESTED`. A later `APPROVED` or `DISMISSED` review clears it. A probe with a later comment, a later pending review, and a comment from another user all still block. `tests/scaffold/merge-policy.test.ts` covers the comment-after-request case for both `hasFailingReview` and `canCompleteAutoMerge` with green checks. `docs/stack/testing.md` says a later comment does not clear the request and a later `APPROVED` or `DISMISSED` review does.
- Attempt 1 finding 2 is fixed. `scripts/check-reviews.mjs` and the reviews call in `scripts/enable-auto-merge.mjs` both pass `gh api --paginate --slurp` and flatten the pages. The files call paginates the same way. The merge-policy test asserts both scripts contain `--paginate` and `--slurp`.
- Attempt 1 finding 3 is fixed. `src/shared/infrastructure/lib/auth-client.ts` and `src/shared/types/auth.ts` are in `SENSITIVE_PATTERNS`, `.github/CODEOWNERS` matches `renderCodeowners()`, and both paths are sensitive cases in the test. Those files are the auth client and the `AuthSession` schemas.
- Attempt 1 finding 4 is fixed. `/.dev.vars`, `/.dev.vars.example`, and `/.dev.vars.*` are sensitive. `.dev.vars.production` and `.dev.vars.staging` match `Wrangler and secrets config`. The test includes `.dev.vars.production`.
- Attempt 1 finding 5 is fixed. `pathsFromPullRequestFiles` keeps `filename` and `previous_filename`, and `scripts/enable-auto-merge.mjs` runs the policy on that list. A rename from `src/server/auth/better-auth.ts` to an ordinary path does not queue. An ordinary rename still queues.
- Attempt 1 finding 6 is fixed. `canQueueAutoMerge` and `canCompleteAutoMerge` return `draft` for a draft with an ordinary file list, including when the required checks are green. The test sets `draft: true` for both. `.github/workflows/auto-merge.yml` passes `github.event.pull_request.draft` as `PR_DRAFT`, and the script treats only `'true'` as a draft. `ready_for_review` and `converted_to_draft` are workflow triggers.
- Attempt 1 finding 7 is fixed. `docs/stack/testing.md` says `.github/workflows/ci.yml` runs two jobs on push to `main` and on pull requests: `Run Tests & Coverage` (with SonarCloud in that same job) and `Typecheck`. `No failing reviews` is attributed to `.github/workflows/review-gate.yml` on pull requests and pull request reviews.
- The ruleset JSON matches the strict reading: `bypass_actors` is `[]`, `required_approving_review_count` is 0, `dismiss_stale_reviews_on_push` is true, `require_code_owner_review` is true, and the four checks are the ones above. `require_extra_approval_for_unattributed_changes` stays true, which is the live ruleset value and has no effect when the approval count is 0. `scripts/enable-auto-merge.mjs` queues with `gh pr merge --auto --squash` and does not pass `--admin`. The workflow file does not pass `--admin`.
- This change touches workflows, CODEOWNERS, rulesets, and agent rules. Running the policy on the 31 diff paths returns `sensitive path`, so this pull request does not queue auto-merge. `evidence/KH-34/commands/this-pr-decision.json` reaches the same conclusion. Its `fileCount` is still 22 and the list includes the directory `.github/rulesets/` rather than the 31 files. The policy run on the diff is the check that matters.
- Re-ran `npx vitest run tests/scaffold/merge-policy.test.ts`: 38 tests passed. Committed `evidence/KH-34/commands/npm-test.txt` shows 26 files and 402 tests passed. `evidence/KH-34/README.md` still says 396 tests. The command log is the count that matches the tree. `evidence/KH-34/commands/npm-typecheck.txt` shows `tsc --noEmit` after route-tree generation.
- `evidence/KH-34/commands/repo-before.json` shows `allow_auto_merge: false`. `evidence/KH-34/commands/ruleset-before.json` is the live ruleset before apply. `.agents/git-flow.md` says `scripts/apply-development-shield.mjs` needs repository administration. The live ruleset not being patched yet matches the plan and is not a finding.
