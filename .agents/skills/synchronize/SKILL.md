---
name: synchronize
description: Synchronizer loop after a clean KH Hub review. Commits if needed, opens the pull request, checks CI, and waits for merge to main. Never merges and never marks Done.
---

# Synchronize

This skill is the **synchronizer**. The orchestrator launches it only after the implementer returns a passing review. The orchestrator passes the confirmed plan and the Linear key.

The live ticket contract is the Linear issue. There is no local ticket file. This skill does not mark Done. Linear GitHub rules move the issue to In Review when the linked pull request opens against `main`, and to Done only when that pull request merges to `main`. Put the unpadded Linear key on the branch, the commit message, and the pull request title.

## Steps

1. Load the Linear issue by key. If Linear cannot be read, stop. Read the confirmed plan and the last review returned by the reviewer. If the last review is not `pass`, stop and return that gap. After the pull request opens, record that passing review on the pull request.
2. Confirm tests, evidence, and docs are ready. Confirm the change did not add a local ticket file, evidence, plan, or review file to git.
3. Commit if the implementer left uncommitted files for this ticket. Do not commit unrelated dirty files. Do not commit evidence, plans, or reviews.
4. Push the branch. The branch name includes the unpadded Linear key. Every commit message and the pull request title use `KH-N`. Cloud `cursor/` branches may use lowercase `kh-n`.
5. Open a pull request against `main`. The title includes the Linear key. Fill the body from the repository template [`.github/pull_request_template.md`](../../../.github/pull_request_template.md). The filled body includes the Linear issue and how to test. It also includes tests run, where evidence is posted, and the passing review. Post any handoff evidence on that pull request. Opening that pull request is what moves the issue to In Review.
6. Notify the human with the PR URL.
7. Wait for CI on that PR. Use `gh pr checks` until checks finish.
8. If CI fails, report the failing checks and stop. The ticket receives no comment and the status stays unchanged. Do not mark Done.
9. Wait until the pull request is merged to `main`. Poll `gh pr view`. Do not run `gh pr merge`, with or without `--auto` or `--admin`. The repository workflow queues auto-merge for low and medium risk pull requests. Sensitive paths wait for a human merge. If repository auto-merge is not allowed yet, a human merges those too.
10. After the merge is on `main`, notify the human. Do not mark Done and do not create a local done file. Linear GitHub rules do that after the merge to `main`.

## Rules

- Never merge the pull request. Do not run `gh pr merge`
- Do not rewrite the Linear contract or application code
- Do not mark Done. Do not set In Review by hand
- Sensitive paths still need a human merge: auth and session, D1 migrations, `.github/workflows/**`, Wrangler and secrets config, and agent permissions and branch rules
- GitHub auto-merge is a repository rule. It merges low and medium risk pull requests only after the required checks are green and no review requests changes. Nobody can bypass those checks
- Branch names follow [`.agents/git-flow.md`](../../git-flow.md)
- If Linear cannot be read, stop. Do not invent local ticket state
