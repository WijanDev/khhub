# Review — KH-53 attempt 1

- **Jira:** KH-53
- **Plan:** `roadmap/plans/KH-53.md`
- **Reviewer:** new agent for this attempt; did not implement the change
- **Result:** pass
- **Date:** 2026-12-23
- **Branch:** `cursor/kh-53-release-notes-56d8`
- **Commit:** `7254ebeb3cbce9a83bca380a71dedfee5ae4c3de`
- **Base:** `origin/main` at `beefe367b3054d4016df67cb8b458cdc013da8f6`
- **Jira status observed:** En curso. This review did not change Jira.

## Checked

- Plan and confirmed Jira acceptance criteria
- Diff vs ticket scope
- Acceptance criteria
- Tests
- Evidence under `evidence/KH-53/`
- Docs match the code
- No local ticket file was added

Also inspected:

- Live Jira KH-53 via `getJiraIssue` (`cloudId` `97671d09-1e07-467f-ab58-8aea230d45dd`). Summary, Outcome, and Why match the plan. Status En curso. Comment count 0. Updated `2026-12-23T22:27+0100`. Not Finalizado.
- Confirmed plan `roadmap/plans/KH-53.md`
- `git diff origin/main...HEAD` on `cursor/kh-53-release-notes-56d8` (working tree clean before this review file)
- `.github/release.yml`, `.github/workflows/release-notes.yml`, `scripts/generate-release-notes.mjs`, and `tests/scaffold/release-notes.test.ts`
- `docs/features/release-notes.md`, `docs/docs.md`, `docs/stack/testing.md`, and `docs/stack/monorepo.md`
- `.github/workflows/ci.yml`, `.github/workflows/auto-merge.yml`, `.github/rulesets/development-shield.json`, `vitest.config.ts`, and `sonar-project.properties` (KH-27, KH-34, and coverage-gate files unchanged vs `origin/main`)
- Live GitHub repository `WijanDev/khhub` on `main`: no GitHub Releases, no tags, no `.github/release.yml`, and no release-notes workflow. Workflows remain `CI`, `Auto-merge`, `Jira key`, and `Review gate`.
- Official GitHub docs: automatically generated release notes list merged pull requests; `.github/release.yml` needs a `*` catch-all; `gh release create --generate-notes` publishes those notes; generate-notes needs Contents write
- Independent `npx vitest run tests/scaffold/release-notes.test.ts` (6 passed), `npm test` (33 files, 444 tests passed), and `npm run typecheck` after `node scripts/generate-route-tree.mjs` (exit 0)
- Independent CLI runs of `node scripts/generate-release-notes.mjs` for a merge to `main`, a close without merge, and a merge to `develop`

## Acceptance criteria

| Criterion | Result | Evidence |
| --- | --- | --- |
| Given a pull request that merges to `main`, when that merge lands, then release notes are generated from that pull request | met | `.github/workflows/release-notes.yml` runs on `pull_request` `closed` against `main` and, when `merged == true`, runs `gh release create --generate-notes`. Independent happy-path test and CLI both produce a What's Changed note for the merged pull request. |
| Given those generated notes, when a reader opens them, then they come from merged pull requests | met | Published notes come from GitHub automatically generated release notes. `.github/release.yml` uses the `What's Changed` category with the `*` catch-all so every merged pull request can appear. Docs name that generator as the source. |
| Given a pull request that closes without merging, or that merges to a branch other than `main`, when the event is inspected, then release notes are not generated | met | Unmerged close: job `if: github.event.pull_request.merged == true` skips the job. Other base: workflow `branches: [main]` does not start. Independent tests and CLI skip both paths. |
| Given KH-27 and KH-34, when this change is inspected, then those tickets are unchanged | met | Diff does not touch lint, `.github/workflows/ci.yml`, `.github/workflows/auto-merge.yml`, `scripts/merge-policy.mjs`, `scripts/enable-auto-merge.mjs`, or `.github/rulesets/development-shield.json`. CI still has no ESLint step. Auto-merge workflow is unchanged. |
| Given CI, when this change lands, then there is no coverage gate. Coverage gating stays on Sonar | met | `ci.yml` still runs `npm run test:coverage` and Sonar. No `coverageThreshold`, `--coverage.thresholds`, or Vitest `thresholds`. `vitest.config.ts` collects coverage with no gate. |
| Jira outcome: release notes are generated from pull requests that merge to main | met | Merge-to-main workflow, GitHub generate-notes, release config, tests, evidence, and docs match that outcome. KH-44 status loop is unchanged. |

## Findings

- None

## Evidence notes

- Inspected `evidence/KH-53/README.md` and `commands/npm-test.txt`, `kh-53-tests.txt`, `npm-typecheck.txt`, `generate-release-notes.txt`, and `jira-kh-53-status.txt`.
- Independent targeted Vitest: 1 file, 6 tests passed.
- Independent `npm test`: 33 files, 444 tests passed, matching `commands/npm-test.txt`.
- Independent `npm run typecheck`: `tsc --noEmit` exited 0 after `node scripts/generate-route-tree.mjs`. Evidence `commands/npm-typecheck.txt` shows the same command header and an `EXIT:0` line.
- Independent CLI matched `commands/generate-release-notes.txt`: a merge to `main` prints the What's Changed line; a close without merge and a merge to `develop` print the skip message and exit 0.
- Independent Jira KH-53 read matches `commands/jira-kh-53-status.txt`: En curso, not Finalizado.
- Plan expected green tests, the workflow and generator contract, and the Jira read of KH-53 after En curso. Those artifacts are present. A live GitHub Release is not in evidence. This review happens before the synchronizer opens the pull request, and GitHub generate-notes publishes after the workflow is on `main` and a later pull request merges.
- No secrets, `.dev.vars`, cookies, or `.wrangler` state are stored under `evidence/KH-53/`.
- No local ticket file. Search found `roadmap/plans/KH-53.md` and `evidence/KH-53/` for this key. `docs/use-cases/` was not changed. Retired `roadmap/todo`, `backlog`, `blocked`, `done`, and `in-progress` directories are absent.

## Checklist notes

- Ticket scope files: `.github/release.yml`, `.github/workflows/release-notes.yml`, `scripts/generate-release-notes.mjs`, `tests/scaffold/release-notes.test.ts`, `docs/docs.md`, `docs/features/release-notes.md`, `docs/stack/monorepo.md`, `docs/stack/testing.md`, `evidence/KH-53/`, and `roadmap/plans/KH-53.md`. No unrelated application, lockfile, CI, auto-merge, ruleset, or README changes.
- `.github/workflows/` is a CODEOWNERS path. This pull request waits for a human merge. This review did not merge.
- Authorization and Start server boundary: not in scope. No `src/` change. The workflow uses `contents: write` only to publish the release.
- Jira KH-53 remains En curso. This review did not transition Jira, open a pull request, or mark Finalizado.

## Non-blocking observations

- Live Jira KH-53 description records Outcome and Why. The Given/When/Then items live on the confirmed plan. The implementation matches both.
- GitHub generates notes when a release is created. The confirmed plan records that difference and publishes a prerelease tagged `notes-pr-<number>` on each merge to `main`.
- The first release after this lands has no previous tag, so GitHub generate-notes can list earlier merged pull requests. Later `notes-pr-*` tags bound each following release. The notes still come from merged pull requests.
- `scripts/generate-release-notes.mjs` writes a local preview and gates the skip paths. The published body is `gh release create --generate-notes`. Docs state that split.
- The workflow file test checks that `release-notes.yml` mentions `pull_request`, `closed`, `main`, and generate-notes. The unmerged skip is the job `if`. The other-base skip is `branches: [main]`. Both are present in the workflow.
- The implementation is one commit. This review cannot observe a separate failing-test commit. The new tests exist, cover the planned happy path and failure cases, and pass.
- Plan branch name is `cursor/kh-53-release-notes-56d8`, which matches the checked-out branch. `.agents/git-flow.md` still names `feat/KH-<jira-key>-slug`. The confirmed plan records the cloud branch. This does not change ticket scope.
