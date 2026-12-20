---
name: synchronize
description: Synchronizer loop after a clean KH Hub review. Commits if needed, opens the pull request, checks CI, waits for the human merge to main, then moves tickets to done. Never merges.
---

# Synchronize

This skill is the **synchronizer**. The orchestrator launches it only after the implementer returns a passing review file.

The repository `roadmap/` tree is the ticket store for now. There is no Jira or other external tracker yet.

## Steps

1. Read `roadmap/plans/KH-XXX.md`, the ticket, and the last `roadmap/reviews/KH-XXX/attempt-N.md`. If the last review is not `pass`, stop and return that gap.
2. Confirm tests, evidence, docs, and in-progress roadmap state are in the change set.
3. Commit if the implementer left uncommitted ticket files. Do not commit unrelated dirty files.
4. Push `feat/KH-XXX-slug`.
5. Open a pull request against `main`. The body includes ticket ID, use cases, tests run, evidence path, and the passing review file.
6. Notify the human with the PR URL.
7. Wait for CI on that PR. Use `gh pr checks` until checks finish.
8. If CI fails, leave the ticket in `in-progress/`, report the failing checks, and stop.
9. Wait until the pull request is merged to `main`. Poll `gh pr view`. Do not merge. Today a human merges.
10. After the merge is on `main`, move the ticket to `roadmap/done/`, set `Status: done`, and update [`roadmap/roadmap.md`](../../../roadmap/roadmap.md). If a parent ticket's children are all `done/`, move the parent too.
11. Notify the human that `main` contains the change and the ticket is `done/`.

## Rules

- Never merge the pull request
- Do not rewrite use cases or application code
- Do not move a ticket to `done/` before the merge to `main`
- Auth, migrations, CI workflows, Wrangler/secrets, and branch rules still need a human merge
- Later auto-merge is a GitHub rule from KH-110, not an agent action
- Branch names follow [`.agents/git-flow.md`](../../git-flow.md)
