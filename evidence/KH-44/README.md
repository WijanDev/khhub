# Evidence — KH-44

- **Ticket:** KH-44
- **Use cases:** none (Jira status automation chore)
- **Result:** repo contract is in place; live Automation is not moving work items, and this session cannot enable the rules
- **Date:** 2026-12-23

## Artifacts

| File or command | What it proves |
| --- | --- |
| `commands/npm-test.txt` | `npm test` — 27 files, 410 tests passed, including the KH-44 status-loop tests |
| `commands/kh-44-tests.txt` | The eight KH-44 acceptance tests pass |
| `commands/npm-typecheck.txt` | `npm run typecheck` exits 0 |
| `commands/jira-kh-44-status.txt` | KH-44 moved from Por hacer to En curso when implementation started, and was not marked Finalizado |
| `commands/jira-github-linking.txt` | GitHub for Atlassian already links KH-34: merged pull request, GitHub instance, and `development[pullrequests].all > 0` |
| `commands/jira-key-link-rule.txt` | Unpadded `KH-44` matches a work-item key. Padded `KH-021` does not |
| `commands/automation-access.txt` | Automation REST API returns HTTP 403 without an API token. This session cannot list or create Jira Automation rules |
| `commands/jira-live-status-gap.txt` | KH-46 stayed Por hacer after its linked PR opened and merged to `main`. KH-34 moved to Finalizado by a human, not by Automation. No KH item is En revisión |

## Notes

- No product use case. Proof is the status-loop tests, Jira reads, and the GitHub development panel on an already linked ticket.
- Planning start has no DevOps trigger, so the orchestrator transitions to En curso when planning starts.
- Implementation start uses Branch created → En curso. The implementer also moves Por hacer to En curso if the work item is still Por hacer.
- Pull request created against `main` → En revisión.
- Pull request merged to `main` with `development[pullrequests].open = 0` → Finalizado.
- Plan start, branch creation, and CI failure do not move a work item to Finalizado.
- Live rule enablement still needs a Jira project administrator if those rules are not already on. This session could not open the Automation UI.
- Session cookies, `.dev.vars`, and secret values are not stored here.
