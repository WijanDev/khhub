# Evidence — KH-48

- **Ticket:** KH-48
- **Use cases:** none (CI dependency vulnerability report chore)
- **Result:** pass
- **Date:** 2026-12-23

## Artifacts

| File or command | What it proves |
| --- | --- |
| `commands/npm-test.txt` | `npm test` — 29 files, 419 tests passed, including `tests/scaffold/dependency-audit-ci.test.ts` |
| `commands/kh-48-tests.txt` | The KH-48 scaffold tests pass |
| `commands/npm-typecheck.txt` | `npm run typecheck` exits 0 after `scripts/generate-route-tree.mjs` |
| `commands/npm-audit-report.txt` | Local `node scripts/npm-audit-report.mjs` prints `npm audit` counts and package findings, then exits 0 |
| `commands/ci-workflow.diff` | CI gains a `Dependency audit` job that runs `node scripts/npm-audit-report.mjs` |

## Notes

- No product use case. The proof is the CI workflow, the scaffold tests, and the local `npm audit` report.
- CI job `Dependency audit` runs `npm ci --ignore-scripts`, then `node scripts/npm-audit-report.mjs`. That script runs `npm audit` and writes the vulnerability report.
- The current lockfile already has findings. The job reports them and does not run `npm audit fix`.
- Dependabot alerts need a repository admin setting. This ticket does not change GitHub admin settings.
- Required checks on `main` stay `Run Tests & Coverage`, `SonarCloud Code Analysis`, `Typecheck`, and `No failing reviews`.
- Session cookies, `.dev.vars`, `.wrangler` state, and secret values are not stored here.
