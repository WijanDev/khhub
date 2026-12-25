---
name: synchronize
description: Synchronizer loop after a clean KH Hub review. Commits if needed, opens the pull request, checks CI, and waits for merge to main. Never merges and never marks the Jira issue Finalizado.
---

# Synchronize

This skill is the **synchronizer**. The orchestrator launches it only after the implementer returns a passing review. The orchestrator passes the confirmed plan and the Jira key.

The live ticket contract is the Jira work item. There is no local ticket file. This skill does not mark the work item Finalizado. Jira Automation moves it to En revisión when the linked pull request opens against `main`, and to Finalizado only when that pull request merges to `main`. Put the unpadded Jira key on the branch, the commit message, and the pull request title.

## Steps

1. Load the Jira work item by key. If Jira cannot be read, stop. Read the confirmed plan and the last review returned by the reviewer. If the last review is not `pass`, stop and return that gap. After the pull request opens, record that passing review on the pull request.
2. Confirm tests, evidence, and docs are ready. Confirm the change did not add a local ticket file, evidence, plan, or review file to git.
3. Commit if the implementer left uncommitted files for this ticket. Do not commit unrelated dirty files. Do not commit evidence, plans, or reviews.
4. Push the branch. The branch name includes the unpadded Jira key. Every commit message and the pull request title use `KH-N`. Cloud `cursor/` branches may use lowercase `kh-n`.
5. Open a pull request against `main`. The title includes the Jira key. Fill the body from the repository template [`.github/pull_request_template.md`](../../../.github/pull_request_template.md). The filled body includes the Jira ticket and how to test. It also includes tests run, where evidence is posted, and the passing review. Post any handoff evidence on that pull request. Opening that pull request is what moves the work item to En revisión.
6. Notify the human with the PR URL.
7. Wait for CI on that PR. Use `gh pr checks` until checks finish.
8. If CI fails, report the failing checks and stop. Jira Automation comments on the work item and leaves the status unchanged. Do not mark the work item Finalizado.
9. Wait until the pull request is merged to `main`. Poll `gh pr view`. Do not run `gh pr merge`, with or without `--auto` or `--admin`. The repository workflow queues auto-merge for low and medium risk pull requests. Sensitive paths wait for a human merge. If repository auto-merge is not allowed yet, a human merges those too.
10. After the merge is on `main`, notify the human. Do not mark the work item Finalizado and do not create a local done file. Automation does that after the merge to `main`.

## Rules

- Never merge the pull request. Do not run `gh pr merge`
- Do not rewrite the Jira contract or application code
- Do not mark a Jira issue Finalizado. Do not set En revisión by hand
- Sensitive paths still need a human merge: auth and session, D1 migrations, `.github/workflows/**`, Wrangler and secrets config, and agent permissions and branch rules
- GitHub auto-merge is a repository rule. It merges low and medium risk pull requests only after the required checks are green and no review requests changes. Nobody can bypass those checks
- Branch names follow [`.agents/git-flow.md`](../../git-flow.md)
- If Jira cannot be read, stop. Do not invent local ticket state
