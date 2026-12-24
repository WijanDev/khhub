# Evidence — KH-57

- **Ticket:** KH-57
- **Use cases:** none (auto-merge credential so post-merge workflows still run)
- **Result:** pass
- **Date:** 2026-12-24

## Artifacts

| File or command | What it proves |
| --- | --- |
| `commands/npm-test.txt` | `npm test` — 35 files, 454 tests passed, including `tests/scaffold/auto-merge-token.test.ts` |
| `commands/kh-57-tests.txt` | The four auto-merge token acceptance tests pass |
| `commands/npm-typecheck.txt` | `npm run typecheck` exits 0 after `scripts/generate-route-tree.mjs` |
| `commands/missing-token.txt` | The merge script exits 1 when `GH_TOKEN` is empty and does not use `GITHUB_TOKEN` |
| `commands/auto-merge-workflow.txt` | The workflow reads `secrets.AUTO_MERGE_TOKEN`, fails when it is missing, and does not use `github.token` |
| `commands/jira-kh-57-status.txt` | KH-57 moved to En curso when implementation started, and was not marked Finalizado |

## Notes

- No product use case. Proof is the workflow contract, the missing-token failure, and the tests.
- The GitHub secret is not created in this change. No token value is stored here.
- `notes-pr-60` is not published by this change. Creating `AUTO_MERGE_TOKEN` later does not replay the skipped PR 60 events.
- `.github/workflows/` is a sensitive path, so this pull request waits for a human merge.
