# Coverage gate

KH-52 turns the coverage report into a required gate. A drop in test coverage fails the pull request and blocks the merge. Coverage that holds stays a report.

Coverage is only a report today on `main` until this change lands. A drop can still merge. This gate is for KH-34 auto-merge: `Run Tests & Coverage` is already a required check. A failing coverage check does not move the work item to Finalizado; that remains KH-44. KH-27 does not cover coverage.

## What the gate does

On a pull request, after `npm run test:coverage`, CI runs [`scripts/check-coverage-drop.mjs`](../../scripts/check-coverage-drop.mjs). The script reads Vitest `json-summary` totals for statements, branches, functions, and lines, measures the same totals on the pull request base commit, and compares them.

| Result | CI |
| --- | --- |
| Every metric holds or rises versus the base branch | Coverage stays a report. The job continues |
| Any of those metrics drops | The pull request fails. The required check `Run Tests & Coverage` blocks the merge |

A push to `main` still runs coverage as a report. Local `npm run test:coverage` stays a report.

Vitest `coverage.thresholds` is a minimum floor. A drop that stays above a floor would still merge. This gate compares the pull request with the base branch instead of a fixed floor.

## Out of scope

- Lint and leftover-file work (KH-27)
- The KH-44 status loop
- Changing GitHub admin settings, required check names, or [`.github/rulesets/development-shield.json`](../../.github/rulesets/development-shield.json)
