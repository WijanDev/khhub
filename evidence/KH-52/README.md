# Evidence — KH-52

- **Ticket:** KH-52
- **Use cases:** none (coverage drop gate)
- **Result:** pass
- **Date:** 2026-12-23

## Artifacts

| File or command | What it proves |
| --- | --- |
| `commands/npm-test.txt` | `npm test` — 33 files, 446 tests passed, including `tests/scaffold/coverage-gate.test.ts` |
| `commands/kh-52-tests.txt` | The eight KH-52 acceptance tests pass |
| `commands/npm-typecheck.txt` | `npm run typecheck` exits 0 after `scripts/generate-route-tree.mjs` |
| `commands/npm-test-coverage.txt` | `npm run test:coverage` writes the Vitest report, including `json-summary` |
| `commands/coverage-held.txt` | Branch coverage rose versus `origin/main` and stayed a report |
| `commands/fixture-held.txt` | Equal fixture coverage exits 0 and stays a report |
| `commands/fixture-drop.txt` | A statements drop exits 1 and fails the gate |
| `commands/jira-kh-52-status.txt` | KH-52 moved from Por hacer to En curso when implementation started, and was not marked Finalizado |

## Notes

- No product use case. Proof is the gate tests, fixture hold and drop runs, the live comparison against `main`, and the Jira status read.
- A drop fails the existing required check `Run Tests & Coverage`. Required check names and the live ruleset stay unchanged.
- `.github/workflows/ci.yml` is a sensitive path, so this pull request waits for a human merge.
- Session cookies, `.dev.vars`, and secret values are not stored here.
