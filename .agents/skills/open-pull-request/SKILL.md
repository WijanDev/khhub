---
name: open-pull-request
description: Commits a clean KH Hub ticket change, opens a GitHub pull request, and notifies the user with the PR URL. Use after recursive review reports no findings, or when the workflow reaches the commit and PR steps.
---

# Open pull request

Run this only after [review-change](../review-change/SKILL.md) reports no findings.

## Steps

1. Confirm tests, evidence, docs, and roadmap are in the change set
2. Commit with a concise message that states why the ticket changed
3. Push the branch
4. Open a pull request against `main`
5. PR body includes ticket ID, use cases, tests run, evidence path, and remaining follow-ups
6. Notify the user with the PR URL

## Rules

- Developing a ticket through the agent loop includes this commit and PR
- Never merge the pull request. Today a human merges. Later auto-merge is a GitHub rule from KH-110, not an agent action
- Do not commit unrelated dirty files from earlier work
- Branch names and deploy targets follow [`.agents/git-flow.md`](../../git-flow.md)
- Until `main` exists, open the PR against the current integration branch
