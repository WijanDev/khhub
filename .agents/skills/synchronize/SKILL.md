---
name: synchronize
description: Synchronizer loop after a clean KH Hub review. Commits if needed, opens the pull request, checks CI, waits for the human merge to main, then moves tickets to done. Never merges.
---

# Synchronize

This skill is the **synchronizer**. The orchestrator launches it only after the implementer returns a passing review file. The orchestrator passes the plan path and the Jira key.

The live ticket contract is the Jira work item. Local `roadmap/` tickets stay until a later ticket remaps ids and retires those files.

## Steps

1. Read `roadmap/plans/KH-XXX.md`, the Jira key, the local ticket while those files remain, and the last review file. If the last review is not `pass`, stop and return that gap.
2. Confirm tests, evidence, docs, and in-progress roadmap state are in the change set.
3. Commit if the implementer left uncommitted ticket files. Do not commit unrelated dirty files.
4. Push the ticket branch. Until ids are remapped, the branch may still use the local ticket slug. Include the Jira key in the pull request title.
5. Open a pull request against `main`. The title includes the Jira key. The body includes the Jira key, tests run, evidence path, and the passing review file.
6. Notify the human with the PR URL.
7. Wait for CI on that PR. Use `gh pr checks` until checks finish.
8. If CI fails, leave the ticket in `in-progress/`, report the failing checks, and stop.
9. Wait until the pull request is merged to `main`. Poll `gh pr view`. Do not merge. Today a human merges.
10. After the merge is on `main`, move the local ticket to `roadmap/done/`, set `Status: done`, and update [`roadmap/roadmap.md`](../../../roadmap/roadmap.md). If a parent ticket's children are all `done/`, move the parent too.
11. Notify the human that `main` contains the change and the ticket is `done/`.

## Rules

- Never merge the pull request
- Do not rewrite the Jira contract or application code
- Do not move a ticket to `done/` before the merge to `main`
- Auth, migrations, CI workflows, Wrangler/secrets, and branch rules still need a human merge
- Later auto-merge is a GitHub rule from KH-110, not an agent action
- Branch names follow [`.agents/git-flow.md`](../../git-flow.md) until a later ticket remaps them
