# Review — KH-52 attempt 1

- **Jira:** KH-52
- **Plan:** `roadmap/plans/KH-52.md`
- **Reviewer:** new agent for this attempt; did not implement the change
- **Result:** pass
- **Date:** 2026-12-23
- **Branch:** `cursor/KH-52-coverage-gate-614d`
- **Commit:** `5b8fd2d7a0b94daa2759a4d388f3ee76879a5b4c`
- **Base:** `origin/main` at `beefe367b3054d4016df67cb8b458cdc013da8f6`
- **Jira status observed:** En curso. This review did not change Jira.

## Checked

- Plan and confirmed Jira acceptance criteria
- Diff vs ticket scope
- Acceptance criteria
- Tests
- Evidence under `evidence/KH-52/`
- Docs match the code
- No local ticket file was added

Also inspected:

- Live Jira KH-52 via `getJiraIssue` (`cloudId` `97671d09-1e07-467f-ab58-8aea230d45dd`). Summary, Outcome, and Why match the plan. Status En curso. Comment count 0. Updated `2026-12-23T19:54+0100`. Not Finalizado.
- Confirmed plan `roadmap/plans/KH-52.md`
- `git diff origin/main...HEAD` on `cursor/KH-52-coverage-gate-614d` (working tree clean before this review file)
- `.github/workflows/ci.yml`, `scripts/check-coverage-drop.mjs`, `vitest.config.ts`, and `tests/scaffold/coverage-gate.test.ts`
- `docs/features/coverage-gate.md`, `docs/docs.md`, `docs/stack/testing.md`, and `docs/stack/monorepo.md`
- `.github/rulesets/development-shield.json`, `.github/workflows/auto-merge.yml`, `scripts/merge-policy.mjs`, and `docs/features/jira-status-automation.md` (unchanged vs `origin/main`)
- Live GitHub ruleset `Development shield` on `WijanDev/khhub`: required checks remain `Run Tests & Coverage`, `SonarCloud Code Analysis`, `Typecheck`, and `No failing reviews`. Ruleset last update `2026-12-23T11:04:32.919Z`. Live `main` CI still runs `npm run test:coverage` with no drop gate.
- Official Vitest 4 coverage docs: `coverage.thresholds` is a minimum floor; `json-summary` writes totals for statements, branches, functions, and lines
- Independent `npx vitest run tests/scaffold/coverage-gate.test.ts` (8 passed), `npm test` (33 files, 446 tests passed), `npm run typecheck` after `node scripts/generate-route-tree.mjs` (exit 0), and `npm run test:coverage` (exit 0; totals statements 65.79, branches 59.87, functions 66.27, lines 66.24)
- Independent CLI runs of `node scripts/check-coverage-drop.mjs` for holding fixtures, a statements drop, a missing current summary, a missing baseline, and the live comparison against `origin/main`

## Acceptance criteria

| Criterion | Result | Evidence |
| --- | --- | --- |
| Given a pull request whose statements, branches, functions, and lines coverage hold or rise versus the base branch, when CI runs, then coverage stays a report and `Run Tests & Coverage` does not fail for coverage | met | `compareCoverage` treats equal or higher metrics as a report. Holding and rising unit tests pass. Independent fixture hold exits 0. Independent live comparison versus `origin/main` rose on all four metrics and exited 0 with `Coverage stays a report`. CI runs the checker only after `npm run test:coverage` and continues the job when the checker exits 0. |
| Given a pull request whose coverage drops on any of those metrics versus the base branch, when CI runs, then the pull request fails | met | Unit test drops each of statements, branches, functions, and lines by 0.01 and expects failure. Independent fixture drop of statements from 80% to 79% exits 1. CI step `Fail when pull request coverage drops` runs `node scripts/check-coverage-drop.mjs` in job `Run Tests & Coverage`. A non-zero exit fails that job and the pull request. |
| Given that failing coverage result, when merge is attempted, then the required check `Run Tests & Coverage` blocks the merge | met | The drop checker is a step of the existing required job `Run Tests & Coverage`. Live ruleset and `.github/rulesets/development-shield.json` still require that check. No new required check name was added. |
| Given a failing coverage check, when Jira Automation runs, then the work item does not move to Finalizado | met | Diff does not change Jira status automation, `.agents/git-flow.md`, or `docs/features/jira-status-automation.md`. Existing docs still say a CI failure comments and leaves status unchanged. Live KH-52 remains En curso, not Finalizado. |
| Given KH-27, when this change is inspected, then lint stays on KH-27 | met | Diff does not add ESLint, `eslint.config.js`, or a CI lint step. `docs/stack/testing.md` still says CI does not run lint. |
| Given GitHub admin settings, when this change lands, then the required check names and the live ruleset stay unchanged | met | Diff does not touch `.github/rulesets/development-shield.json` or apply the development shield. Live required check names are unchanged. |
| Jira outcome: a drop in test coverage fails the pull request and blocks the merge; coverage that holds stays a report | met | Pull request CI compares statements, branches, functions, and lines with the base commit. A drop fails `Run Tests & Coverage`. Holding or rising coverage stays a report. Local `npm run test:coverage` stays a report. A push to `main` skips the drop step. |

## Findings

- None

## Evidence notes

- Inspected `evidence/KH-52/README.md` and `commands/npm-test.txt`, `kh-52-tests.txt`, `npm-typecheck.txt`, `npm-test-coverage.txt`, `coverage-held.txt`, `fixture-held.txt`, `fixture-drop.txt`, and `jira-kh-52-status.txt`.
- Independent targeted Vitest: 1 file, 8 tests passed.
- Independent `npm test`: 33 files, 446 tests passed, matching `commands/npm-test.txt`.
- Independent `npm run typecheck`: `tsc --noEmit` exited 0. Evidence `commands/npm-typecheck.txt` shows the command header and no exit line.
- Independent `npm run test:coverage`: 33 files, 446 tests passed. Totals match `commands/npm-test-coverage.txt` and the current `coverage/coverage-summary.json`.
- Independent fixture hold matched `commands/fixture-held.txt` and exited 0. Independent fixture drop matched `commands/fixture-drop.txt` and exited 1.
- Independent live gate versus `origin/main` matched `commands/coverage-held.txt`: statements 65.28% -> 65.79%, branches 58.79% -> 59.87%, functions 65.53% -> 66.27%, lines 65.72% -> 66.24%. Exit 0. Worktree cleanup left only the ticket checkout.
- Independent Jira KH-52 read matches `commands/jira-kh-52-status.txt`: En curso, not Finalizado.
- Plan expected green tests, local checker output for holding coverage, local checker output for a drop, the workflow text, and the Jira read of KH-52 after En curso. Those artifacts are present. The workflow text was inspected in `.github/workflows/ci.yml`. A live GitHub Actions run of this pull request is not in evidence. This review happens before the synchronizer opens the pull request.
- No secrets, `.dev.vars`, cookies, or `.wrangler` state are stored under `evidence/KH-52/`.
- No local ticket file. Search found `roadmap/plans/KH-52.md` and `evidence/KH-52/` for this key. `docs/use-cases/` was not changed.

## Checklist notes

- Ticket scope files: `.github/workflows/ci.yml`, `docs/docs.md`, `docs/features/coverage-gate.md`, `docs/stack/monorepo.md`, `docs/stack/testing.md`, `evidence/KH-52/`, `roadmap/plans/KH-52.md`, `scripts/check-coverage-drop.mjs`, `tests/scaffold/coverage-gate.test.ts`, and `vitest.config.ts`. No unrelated application, lockfile, ruleset, auto-merge, or README changes.
- `.github/workflows/ci.yml` is a CODEOWNERS path. This pull request waits for a human merge. This review did not merge.
- Authorization and Start server boundary: not in scope. No `src/` change.
- Jira KH-52 remains En curso. This review did not transition Jira, open a pull request, or mark Finalizado.

## Non-blocking observations

- Live Jira KH-52 description records Outcome and Why. The Given/When/Then items live on the confirmed plan. The implementation matches both.
- Evidence `commands/kh-52-tests.txt`, `npm-test.txt`, and `npm-test-coverage.txt` show the nested measurement worktree at `beefe36`. Independent runs on this commit measure `5b8fd2d`. The tests still pass.
- Evidence `commands/npm-typecheck.txt` does not record the exit code. Independent typecheck exited 0.
- The implementation is one commit. This review cannot observe a separate failing-test commit. The new tests exist, cover the planned happy path and failure cases, and pass.
- Plan branch name is `cursor/KH-52-coverage-gate-614d`, which matches the checked-out branch. `.agents/git-flow.md` still names `feat/KH-<jira-key>-slug`. The confirmed plan records the cloud branch. This does not change ticket scope.
- `docs/docs.md` lists the coverage gate under the Jira status heading. The feature page and stack docs describe the gate.
- `npm test` now runs the nested base-commit coverage measurement. That is slower than the previous suite and still passes.
