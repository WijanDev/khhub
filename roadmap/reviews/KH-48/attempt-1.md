# Review — KH-48 attempt 1

- **Jira:** KH-48
- **Plan:** `roadmap/plans/KH-48.md`
- **Reviewer:** new agent for this attempt; did not implement the change
- **Result:** pass
- **Date:** 2026-12-23
- **Branch:** `cursor/kh-48-npm-audit-ci-dfef`
- **Commit:** working tree on `68260dd71f1f0c315afbef8b4ad9eea4746fd412` (same as `origin/main`; implementation is uncommitted)
- **Base:** `origin/main` at `68260dd71f1f0c315afbef8b4ad9eea4746fd412`
- **Jira status observed:** En curso. This review did not change Jira.

## Checked

- Plan and confirmed Jira acceptance criteria
- Diff vs ticket scope
- Acceptance criteria
- Tests
- Evidence under `evidence/KH-48/`
- Docs match the code
- No local ticket file was added

Also inspected:

- Live Jira KH-48 via `getJiraIssue` (`cloudId` `97671d09-1e07-467f-ab58-8aea230d45dd`). Summary, Outcome, and Why match the plan. Status En curso. Comment count 0.
- Confirmed plan `roadmap/plans/KH-48.md`
- `git diff origin/main` plus uncommitted and untracked files on `cursor/kh-48-npm-audit-ci-dfef`
- `.github/workflows/ci.yml`, `scripts/npm-audit-report.mjs`, `tests/scaffold/dependency-audit-ci.test.ts`
- `docs/stack/testing.md`, `docs/stack/monorepo.md`, `docs/architecture/security.md`
- `.github/rulesets/development-shield.json` and `scripts/merge-policy.mjs` (unchanged vs `origin/main`)
- Live GitHub repository `WijanDev/khhub`: `security_and_analysis.dependabot_security_updates.status` is `disabled`; `.github/dependabot.yml` is absent on `main`; live ruleset `Development shield` still requires `Run Tests & Coverage`, `SonarCloud Code Analysis`, `Typecheck`, and `No failing reviews`
- Independent `npm test` (29 files, 419 tests passed), `npx vitest run tests/scaffold/dependency-audit-ci.test.ts` (5 passed), `node scripts/generate-route-tree.mjs` then `npm run typecheck` (exit 0), and `node scripts/npm-audit-report.mjs` (exit 0, 56 findings reported)

## Acceptance criteria

| Criterion | Result | Evidence |
| --- | --- | --- |
| Given a push to `main` or a pull request, when CI runs, then a job reports dependency vulnerabilities with `npm audit` | met | `.github/workflows/ci.yml` already triggers on `push` to `main` and on `pull_request`. New job `dependency-audit` (`name: Dependency audit`) runs `npm ci --ignore-scripts`, then `node scripts/npm-audit-report.mjs`. That script runs `npm audit --json` and `npm audit`. |
| Given `npm audit` finds vulnerabilities, when the job finishes, then the job log contains the audit report | met | Independent local run of `node scripts/npm-audit-report.mjs` wrote counts, package findings, and the human `npm audit` report, then exited 0 with 56 vulnerabilities. Evidence `commands/npm-audit-report.txt` matches that report. The script writes the same summary to stdout, which GitHub Actions stores in the job log, and to `GITHUB_STEP_SUMMARY` when that variable is set. |
| Given Dependabot alerts need a repository admin setting, when this change lands, then GitHub admin settings stay unchanged | met | Diff does not add `.github/dependabot.yml` and does not call GitHub admin APIs. Live repository read still shows Dependabot security updates `disabled`. `.github/dependabot.yml` is still absent on `main`. |
| Given KH-27, KH-44, and KH-34, when this change is inspected, then those tickets are unchanged | met | No ESLint install, no `eslint.config.*`, CI still does not run lint. Diff does not touch Jira status automation, auto-merge, `scripts/merge-policy.mjs`, or leftover-file cleanup. |
| Given GitHub admin settings, when this change lands, then required checks and the live ruleset are unchanged | met | `.github/rulesets/development-shield.json` and `scripts/merge-policy.mjs` are unchanged. Live ruleset required checks remain `Run Tests & Coverage`, `SonarCloud Code Analysis`, `Typecheck`, and `No failing reviews`. `Dependency audit` is not added as a required check. |
| Jira outcome: dependency vulnerabilities are reported by Dependabot or by `npm audit` in CI | met | CI uses `npm audit`. Dependabot stays off because this session must not change GitHub admin settings. The ticket allows either reporter. |

## Findings

- None

## Evidence notes

- Inspected `evidence/KH-48/README.md` and `commands/npm-test.txt`, `kh-48-tests.txt`, `npm-typecheck.txt`, `npm-audit-report.txt`, and `ci-workflow.diff`.
- Independent `npm test`: 29 files, 419 tests passed, including `tests/scaffold/dependency-audit-ci.test.ts` (5 tests).
- Independent `node scripts/npm-audit-report.mjs`: printed `total: 56` with package findings and the human audit report, then `EXIT:0`. Invalid or missing audit JSON made `runNpmAuditReport` return 1. Valid JSON with findings returned 0 and still wrote the report.
- Evidence `commands/ci-workflow.diff` matches the working-tree CI diff against `origin/main`.
- No GitHub Actions run is in evidence. The plan asked for green tests, local `npm audit` output, the reporter summary, and the CI workflow text. Those artifacts are present. A pull request was not required for this review.
- No secrets, `.dev.vars`, cookies, or `.wrangler` state are stored under `evidence/KH-48/`. The audit transcript lists package names and advisory URLs only.
- No local ticket file. Search found only `roadmap/plans/KH-48.md` for this key. `docs/use-cases/` was not changed.

## Checklist notes

- Ticket scope files: `.github/workflows/ci.yml`, `scripts/npm-audit-report.mjs`, `tests/scaffold/dependency-audit-ci.test.ts`, `docs/stack/testing.md`, `docs/stack/monorepo.md`, `docs/architecture/security.md`, `evidence/KH-48/`, and `roadmap/plans/KH-48.md`. No unrelated application, lockfile, ruleset, or README changes. `package.json` and `package-lock.json` are unchanged, so this ticket did not upgrade the vulnerable packages.
- Workflow files are a sensitive path (`.github/CODEOWNERS` and `scripts/merge-policy.mjs`). That is expected. This review does not require a required-check or GitHub admin change.
- Authorization and Start server boundary: not in scope. No `src/` change.
- Jira KH-48 remains En curso. This review did not transition Jira, open a pull request, or mark Finalizado.

## Non-blocking observations

- The implementation is still uncommitted on `cursor/kh-48-npm-audit-ci-dfef`. This review inspected the working tree, as assigned.
- `tests/scaffold/dependency-audit-ci.test.ts` covers workflow text, parser rejection, summary formatting, required-check files, and docs. It does not call `runNpmAuditReport`. Independent reviewer runs confirmed that the reporter exits 0 with findings and exits 1 on invalid or missing audit JSON. Adding that reporter case would lock the CI entry point; the current tests plus evidence still cover the acceptance criteria.
- `docs/stack/testing.md` still says CI `runs four jobs` and then lists five numbered items, because Sonar stays inside the first job. That numbering pattern was already on `origin/main`. The new fourth job text matches `ci.yml`.
- `docs/stack/monorepo.md` still says “Lint, CI typecheck, and leftover-file cleanup stay on later tooling work.” That sentence was already on `origin/main`. The CI table row in the same file now correctly names `npm audit` dependency reporting. Lint leftover work stays on KH-27.
- Plan branch name is `cursor/kh-48-npm-audit-ci-dfef`, which matches the checked-out branch. `.agents/git-flow.md` still names `feat/KH-<jira-key>-slug`. The confirmed plan records the cloud branch. This does not change ticket scope.
- The current lockfile reports 56 vulnerabilities on this review run. The plan recorded 53 earlier on 2026-12-23. The ticket asks to report findings, not to freeze a count or upgrade packages.
