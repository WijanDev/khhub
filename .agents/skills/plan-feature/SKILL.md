---
name: plan-feature
description: Human entry point for KH Hub feature work. Writes the feature plan to roadmap/plans/KH-XXX.md, then launches a separate implementer agent with that plan path. Use when the user asks to plan, develop, implement, or deliver a feature, ticket, or use case.
---

# Plan feature

This is the human entry point. Plan first, save the plan, then hand the path to a different implementer agent.

Read [`AGENTS.md`](../../../AGENTS.md), [`.agents/workflow.md`](../../workflow.md), and [`roadmap/roadmap.md`](../../../roadmap/roadmap.md).

## 1. Plan

Copy [`.agents/templates/feature-plan.md`](../../templates/feature-plan.md).

1. Restate the user request as one ticket. Reuse an existing `KH-XXX` or create one from [`.agents/templates/ticket.md`](../../templates/ticket.md).
2. If the codebase is large or unclear, launch one `explore` agent to locate the current flow, tests, and docs. Do not launch the implementer yet.
3. Identify use cases. Create or update them with [write-use-case](../write-use-case/SKILL.md) when behavior changes.
4. Run [review-practices](../review-practices/SKILL.md) far enough to name libraries, auth checks, tests, evidence, docs, and roadmap files.
5. Write the plan to **`roadmap/plans/KH-XXX.md`**. Do not leave the plan only in chat or in ticket notes.
6. Point the ticket `Plan` line at `roadmap/plans/KH-XXX.md`.
7. If a product decision is missing, keep the plan file, move the ticket to `roadmap/blocked/`, and stop.

Show the human the plan path, ticket, use cases, and scope.

## 2. Hand off to a separate implementer

After `roadmap/plans/KH-XXX.md` exists and the ticket is unblocked:

1. Launch **one** `generalPurpose` implementer agent. Do not continue implementation in the planner agent.
2. Pass the plan path as the handoff contract. The implementer prompt must include:
   - repository root
   - `roadmap/plans/KH-XXX.md`
   - instruction to read that file first
   - instruction to follow [develop-feature](../develop-feature/SKILL.md) and load every specialist skill the loop names
3. Do not paste a second, rewritten plan into the implementer prompt. The file on disk is the source of truth.
4. Do not launch a second implementer for the same ticket.
5. If a separate implementer cannot be launched, stop and tell the human. Do not fall back to same-agent implementation.
6. The implementer may launch helper agents only for a bounded subtask:
   - `explore` — find code or docs
   - review helpers only if the user asked for Bugbot or a security review
7. The implementer must call the specialist skills itself:
   - [write-use-case](../write-use-case/SKILL.md)
   - [review-practices](../review-practices/SKILL.md)
   - [capture-evidence](../capture-evidence/SKILL.md)
   - [sync-docs-roadmap](../sync-docs-roadmap/SKILL.md)
   - [review-change](../review-change/SKILL.md)
   - [open-pull-request](../open-pull-request/SKILL.md)

## 3. Close

When the implementer returns:

1. Check done criteria in [`.agents/workflow.md`](../../workflow.md#12-done-criteria)
2. Notify the human with the PR URL, or with the blocker if the ticket stayed `in-progress/` or `blocked/`

## Rules

- Humans start feature delivery here, not in a specialist skill
- One ticket, one plan file, one separate implementer
- The plan path is `roadmap/plans/KH-XXX.md`
- Planning does not skip use cases, tests, evidence, docs, or roadmap
- The implementer never merges. Today a human merges. Auto-merge waits for KH-110
