# KH-107 — Extend the agent loop with evidence, independent review, PR, CI, and merge sync

- **Status:** in-progress
- **Priority:** P1
- **Area:** tooling
- **Depends on:** KH-106
- **Use cases:** none (chore: process setup)

## Problem

The agent loop needs independent review, evidence beyond screenshots, and ticket completion only after merge to `main`.

## Outcome

- Four roles: orchestrator, implementer, reviewer, synchronizer ([`.agents/roles.md`](../../.agents/roles.md))
- The orchestrator is a proposing model: effort at least `high`, minimum Grok, not Composer
- Implementer, reviewer, and synchronizer may use any model that stays faithful to the confirmed plan
- The human confirms the plan and use cases before implementation
- The implementer uses TDD and never calls `write-use-case`
- Each review attempt is a new reviewer that writes `roadmap/reviews/KH-XXX/attempt-N.md`
- Evidence is any proof of resolution; prefer more proof and E2E proof
- The synchronizer opens the PR, checks CI, waits for the human merge, then moves the ticket to `done/`
- Target after Start unification: Vite+ and Vitest browser mode ([KH-109](../backlog/KH-109-migrate-vite-plus.md), [KH-108](../backlog/KH-108-playwright-evidence.md))
- Merge stays human until [KH-110](../backlog/KH-110-enable-github-automerge.md)

## Test plan

- Docs-only chore; no application tests
- Run `npm test` to confirm the existing suite still passes

## Plan

- `roadmap/plans/KH-107.md`

## Evidence

- `evidence/KH-107/`

## Docs to update

- `AGENTS.md`
- `.agents/workflow.md`
- `.agents/roles.md`
- `.cursor/rules/development-loop.mdc`
- `docs/docs.md`
- `docs/stack/testing.md`

## References

- [`.agents/workflow.md`](../../.agents/workflow.md)
