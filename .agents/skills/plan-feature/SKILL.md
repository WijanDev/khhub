---
name: plan-feature
description: Orchestrator entry point for KH Hub feature work. Checks dependencies, writes use cases and roadmap/plans/KH-XXX.md, waits for human confirmation, then launches a separate implementer and later a synchronizer. Use when the user asks to plan, develop, implement, or deliver a feature, ticket, or use case.
---

# Plan feature

This skill is the **orchestrator**. Plan first, save the plan, wait for the human, then hand the path to a different implementer agent.

Read [`AGENTS.md`](../../../AGENTS.md), [`.agents/roles.md`](../../roles.md), [`.agents/workflow.md`](../../workflow.md), and [`roadmap/roadmap.md`](../../../roadmap/roadmap.md).

The orchestrator owns global intent. It does not implement, review the code change, or open the pull request.

Run this skill only on a proposing orchestrator: effort at least `high`, optimal agent, minimum Grok, not Composer. If the current session does not qualify, stop and tell the human. Do not plan from Composer.

When launching the implementer, reviewers, or synchronizer, the model is free as long as that agent stays faithful to the confirmed plan, use cases, and context.

## 1. Plan

Copy [`.agents/templates/feature-plan.md`](../../templates/feature-plan.md).

1. Restate the user request as one ticket. Reuse an existing `KH-XXX` or create one from [`.agents/templates/ticket.md`](../../templates/ticket.md).
2. Detect dependencies before any handoff:
   - Read `Depends on` and `Parent` on the ticket.
   - `Parent` is a tracker. It does not block the child. Do not implement a parent ticket as one slice.
   - Every `Depends on` ticket must already be in `roadmap/done/`. If not, keep the plan file, move this ticket to `roadmap/blocked/`, record the missing tickets, and stop.
   - If A depends on B and B depends on A, or a longer cycle exists, stop. Tell the human those tickets must be unified because they depend on each other. Do not invent an order.
3. If the codebase is large or unclear, launch one `explore` agent to locate the current flow, tests, and docs. Do not launch the implementer yet.
4. Identify use cases. Create or update them with [write-use-case](../write-use-case/SKILL.md) when behavior changes.
5. If `write-use-case` has any open point, ask the human and stop.
6. Run [review-practices](../review-practices/SKILL.md) far enough to name libraries, auth checks, tests, evidence, docs, and roadmap files. If that review finds a difference between current code, project docs, and library guidance, record it in the plan and tell the human. Do not silently pick a side.
7. Write the plan to **`roadmap/plans/KH-XXX.md`**. Do not leave the plan only in chat or in ticket notes.
8. Point the ticket `Plan` line at `roadmap/plans/KH-XXX.md`.
9. If a product decision is missing, keep the plan file, move the ticket to `roadmap/blocked/`, and stop.

Show the human the plan path, ticket, dependencies, use cases, practices differences, evidence expected, and scope.

**Stop and wait for the human to confirm the plan and use cases.** Do not launch the implementer in the same turn as writing or changing them. Do not treat silence, a self-assessed confidence score, or “no doubts” as confirmation.

## 2. Hand off to a separate implementer

Only after the human has confirmed the plan and use cases, the ticket is unblocked, and dependencies are in `done/`:

1. Launch **one** `generalPurpose` implementer agent. Do not continue implementation in the orchestrator.
2. Pass the plan path as the handoff contract. The implementer prompt must include:
   - repository root
   - `roadmap/plans/KH-XXX.md`
   - instruction to read that file first
   - instruction to follow [develop-feature](../develop-feature/SKILL.md)
   - instruction that it must **not** call `write-use-case`
   - instruction that every review attempt must be a **new** reviewer agent
3. Do not paste a second, rewritten plan into the implementer prompt. The file on disk is the source of truth.
4. Do not launch a second implementer for the same ticket.
5. If a separate implementer cannot be launched, stop and tell the human. Do not fall back to same-agent implementation.
6. The implementer may launch:
   - one `explore` agent for a bounded search
   - one **new** reviewer agent per review attempt, running [review-change](../review-change/SKILL.md)
   - Bugbot or a security review only when the user asks
7. The implementer loads:
   - [review-practices](../review-practices/SKILL.md) only to follow the confirmed plan; if a new difference appears, stop and return it to the orchestrator
   - [capture-evidence](../capture-evidence/SKILL.md)
   - [sync-docs-roadmap](../sync-docs-roadmap/SKILL.md) for docs and `in-progress/` state
   - [review-change](../review-change/SKILL.md) only by launching a different reviewer agent

## 3. Synchronize

When the implementer returns a clean review:

1. Check that `roadmap/reviews/KH-XXX/attempt-N.md` exists and the last result is `pass`.
2. Launch **one** `generalPurpose` synchronizer with [synchronize](../synchronize/SKILL.md).
3. The synchronizer opens the PR, checks CI, waits for the human merge to `main`, then moves the ticket to `done/`.
4. Notify the human with the PR URL, the CI result, or the blocker if the ticket stayed `in-progress/` or `blocked/`.

The orchestrator never merges.

## Rules

- Humans start feature delivery here, not in a specialist skill
- One ticket, one plan file, one implementer, N reviewers, one synchronizer
- The plan path is `roadmap/plans/KH-XXX.md`
- Planning does not skip use cases, tests, evidence, docs, or roadmap
- No implementer until the human confirms the plan and use cases
- Orchestrator model: effort at least `high`, minimum Grok, not Composer
- Implementer, reviewer, and synchronizer models are free if they stay faithful to the confirmed requirements
- No self-scored confidence threshold
- The synchronizer never merges. Today a human merges. Auto-merge waits for KH-110
