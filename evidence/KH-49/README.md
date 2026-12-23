# Evidence — KH-49

- **Ticket:** KH-49
- **Use cases:** none (Jira Automation comment on CI failure)
- **Result:** repo contract is in place; live Automation rule enablement still needs a Jira project administrator
- **Date:** 2026-12-23

## Artifacts

| File or command | What it proves |
| --- | --- |
| `commands/npm-test.txt` | `npm test` — 30 files, 423 tests passed, including the KH-49 comment tests |
| `commands/kh-49-tests.txt` | The four KH-49 acceptance tests pass |
| `commands/npm-typecheck.txt` | `npm run typecheck` exits 0 |
| `commands/jira-kh-49-status.txt` | KH-49 moved from Por hacer to En curso when implementation started, and was not marked Finalizado |
| `commands/jira-github-builds.txt` | GitHub for Atlassian already reports GitHub Actions runs as Jira builds on KH-48 |
| `commands/comment-rule.txt` | The comment is posted by Jira Automation **Build failed** → **Comment on work item**, with no status change |
| `commands/automation-access.txt` | Automation REST API returns HTTP 403 without an API token. This session cannot list or create Jira Automation rules |

## Notes

- No product use case. Proof is the comment-rule tests, Jira reads, and the GitHub development panel on an already linked ticket.
- When CI fails on a linked pull request, Jira Automation comments on the KH work item and does not change its status.
- The comment names `{{build.name}}`, `{{build.state}}`, `{{build.url}}`, and `{{build.refs}}`.
- KH-44 still owns Finalizado on merge to `main`. A CI failure does not move the work item to Finalizado.
- KH-27 lint and KH-34 auto-merge are unchanged.
- No `.github/workflows/jira-ci-comment.yml` was added. GitHub admin settings were not changed.
- Live rule enablement still needs a Jira project administrator if that rule is not already on. This session could not open the Automation UI.
- Session cookies, `.dev.vars`, and secret values are not stored here.
