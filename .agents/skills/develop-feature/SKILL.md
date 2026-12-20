---
name: develop-feature
description: Executes the KH Hub development loop from a saved feature plan. Use when a separate implementer agent receives roadmap/plans/KH-XXX.md and must implement, test, document, review, commit, and open the pull request.
---

# Develop feature

This skill is the implementer loop. Humans start at [plan-feature](../plan-feature/SKILL.md). The implementer is a separate agent and starts by reading `roadmap/plans/KH-XXX.md`.

Follow [`.agents/workflow.md`](../../workflow.md) in order. Do not skip use cases, tests, evidence, review, docs, roadmap, commit, or PR.

## Steps

1. Read `roadmap/plans/KH-XXX.md` first. If that file is missing, stop and return the gap to the planner.
2. Read [`AGENTS.md`](../../../AGENTS.md), the ticket named in the plan, and related docs.
3. Move the ticket to `roadmap/in-progress/` and update [`roadmap/roadmap.md`](../../../roadmap/roadmap.md).
4. If behavior changes, run [write-use-case](../write-use-case/SKILL.md).
5. Run [review-practices](../review-practices/SKILL.md).
6. Implement the ticket scope only. Stay inside the plan.
7. Add or update tests for every new or changed use case. Run the relevant Vitest suite.
8. If the change is user-visible, run [capture-evidence](../capture-evidence/SKILL.md).
9. Run [sync-docs-roadmap](../sync-docs-roadmap/SKILL.md). Keep `roadmap/plans/KH-XXX.md` in the change set.
10. Run [review-change](../review-change/SKILL.md) until no findings remain.
11. Run [open-pull-request](../open-pull-request/SKILL.md) and notify the user with the PR URL.
12. Move the ticket to `done/` only when [workflow done criteria](../../workflow.md#12-done-criteria) pass.

## Helpers

- Use one `explore` agent when locating code would otherwise take a wide search
- Do not start a second implementer
- Launch Bugbot or a security review only when the user asks

## Stop conditions

- Missing plan file → stop and report `roadmap/plans/KH-XXX.md`
- Missing product decision → `roadmap/blocked/`
- Tests fail or review findings remain → stay `in-progress/`
- User asked for docs/roadmap only → do not change application code; still update docs and roadmap
