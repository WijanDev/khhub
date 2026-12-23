# Evidence — KH-50

- **Ticket:** KH-50
- **Use cases:** none (GitHub Jira-key check)
- **Result:** pass
- **Date:** 2026-12-23

## Artifacts

| File or command | What it proves |
| --- | --- |
| `commands/npm-test.txt` | `npm test` — 31 files, 431 tests passed, including `tests/scaffold/jira-key-check.test.ts` |
| `commands/kh-50-tests.txt` | The eight KH-50 acceptance tests pass |
| `commands/npm-typecheck.txt` | `npm run typecheck` exits 0 after `scripts/generate-route-tree.mjs` |
| `commands/checker-samples.txt` | The checker passes a title and commit with `KH-50`, and fails a missing title key, a missing commit key, and padded `KH-021` |
| `commands/git-check.txt` | The git-based checker passes this branch with a `KH-50` title and fails the same commits when the title has no Jira key |
| `commands/workflow.txt` | The `Jira key` workflow runs on pull requests, including title edits, and is a check rather than an autolink |
| `commands/jira-kh-50-status.txt` | KH-50 moved from Por hacer to En curso when implementation started, and was not marked Finalizado |

## Notes

- No product use case. Proof is the checker tests, local checker output, the workflow, and the Jira status read.
- GitHub Free does not autolink Jira keys. This ticket adds a failing check.
- Required checks on `main` stay `Run Tests & Coverage`, `SonarCloud Code Analysis`, `Typecheck`, and `No failing reviews`. This ticket does not change GitHub admin settings.
- Workflow files are a sensitive path, so this pull request waits for a human merge.
- Session cookies, `.dev.vars`, and secret values are not stored here.
