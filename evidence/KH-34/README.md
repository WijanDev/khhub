# Evidence — KH-34

- **Ticket:** KH-34
- **Use cases:** none (merge-policy chore)
- **Result:** pass
- **Date:** 2026-12-21

## Artifacts

| File or command | What it proves |
| --- | --- |
| `commands/npm-test.txt` | `npm test` — 26 files, 402 tests passed, including the KH-34 merge-policy tests |
| `commands/npm-typecheck.txt` | `npm run typecheck` exits 0 after `scripts/generate-route-tree.mjs` writes gitignored `src/routeTree.gen.ts` |
| `commands/this-pr-decision.json` | This change is a sensitive path, so auto-merge stays off even when every required check is green |
| `commands/repo-before.json` | Repository `allow_auto_merge` was false before the apply attempt |
| `commands/ruleset-before.json` | Live `Development shield` ruleset before the apply attempt: pull request required, stale reviews not dismissed, checks `Run Tests & Coverage` and `SonarCloud Code Analysis`, no bypass |

## Notes

- No product use case. The proof is the policy tests plus the GitHub ruleset snapshot.
- Required checks encoded by this change: `Run Tests & Coverage`, `SonarCloud Code Analysis`, `Typecheck`, and `No failing reviews`.
- Evidence presence is not a required check. Jira KH-32 is still open and that job does not exist.
- Strict reading: required checks must be green, a `CHANGES_REQUESTED` review blocks, and `bypass_actors` is empty. Approving reviews stay at 0 for low and medium risk so auto-merge can finish. Sensitive paths require a code owner and do not queue auto-merge.
- `node scripts/apply-development-shield.mjs` exited 1. `commands/apply-ruleset.err` is `gh: Resource not accessible by integration (HTTP 403)`. The integration token cannot change repository administration. An admin still has to run that script.
- `src/routeTree.gen.ts` stays gitignored and is not in this folder.
- Session cookies, `.dev.vars`, and secret values are not stored here.
