---
name: synchronize
description: Synchronizer loop after a clean KH Hub review. Commits if needed, opens the pull request, checks CI, and waits for the human merge to main. Never merges and never transitions Jira.
---

# Synchronize

This skill is the **synchronizer**. The orchestrator launches it only after the implementer returns a passing review file. The orchestrator passes the plan path and the Jira key.

The live ticket contract is the Jira work item. There is no local ticket file. This skill does not transition the Jira issue. [KH-44](https://wijandev.atlassian.net/browse/KH-44) owns marking Jira done after a merge to `main`.

## Steps

1. Load the Jira work item by key. If Jira cannot be read, stop. Read `roadmap/plans/<jira-key>.md` and the last review file. If the last review is not `pass`, stop and return that gap.
2. Confirm tests, evidence, and docs are in the change set. Confirm the change did not add a local ticket file.
3. Commit if the implementer left uncommitted files for this ticket. Do not commit unrelated dirty files.
4. Push the branch `feat/KH-<jira-key>-slug`. Include the Jira key in the pull request title.
5. Open a pull request against `main`. The title includes the Jira key. The body includes the Jira key, tests run, evidence path, and the passing review file.
6. Notify the human with the PR URL.
7. Wait for CI on that PR. Use `gh pr checks` until checks finish.
8. If CI fails, report the failing checks and stop. Do not transition the Jira issue.
9. Wait until the pull request is merged to `main`. Poll `gh pr view`. Do not merge. Today a human merges.
10. After the merge is on `main`, notify the human. Do not transition the Jira issue and do not create a local done file.

## Rules

- Never merge the pull request
- Do not rewrite the Jira contract or application code
- Do not transition a Jira issue
- Auth, migrations, CI workflows, Wrangler/secrets, and branch rules still need a human merge
- Later auto-merge is a GitHub rule from [KH-34](https://wijandev.atlassian.net/browse/KH-34), not an agent action
- Branch names follow [`.agents/git-flow.md`](../../git-flow.md)
- If Jira cannot be read, stop. Do not invent local ticket state
