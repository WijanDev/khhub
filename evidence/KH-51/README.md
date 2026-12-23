# Evidence — KH-51

- **Ticket:** KH-51
- **Use cases:** none (pull request body from the repository template)
- **Result:** pass
- **Date:** 2026-12-23

## Artifacts

| File or command | What it proves |
| --- | --- |
| `commands/npm-test.txt` | `npm test` — 32 files, 438 tests passed, including `tests/scaffold/pull-request-template.test.ts` |
| `commands/kh-51-tests.txt` | The seven KH-51 acceptance tests pass |
| `commands/npm-typecheck.txt` | `npm run typecheck` exits 0 after `scripts/generate-route-tree.mjs` |
| `commands/template-fill.txt` | The repository template asks for the Jira ticket and how to test. A filled body includes both. The unfilled template fails the fill check |
| `commands/jira-kh-51-status.txt` | KH-51 moved from Por hacer to En curso when implementation started, and was not marked Finalizado |

## Notes

- No product use case. Proof is the template tests, the filled sample body, and the Jira status read.
- The live repository had no pull request template on `main`. This ticket adds `.github/pull_request_template.md` so a new body can be filled from it.
- KH-27 lint and KH-34 auto-merge stay unchanged. This ticket does not change GitHub admin settings.
- `.agents/` paths are a sensitive path, so this pull request waits for a human merge.
- Session cookies, `.dev.vars`, and secret values are not stored here.
