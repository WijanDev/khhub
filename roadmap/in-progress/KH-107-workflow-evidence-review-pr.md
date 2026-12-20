# KH-107 — Extend the agent loop with evidence, review, commit, and PR

- **Status:** in-progress
- **Priority:** P1
- **Area:** tooling
- **Depends on:** KH-106
- **Use cases:** none (chore: process setup)

## Problem

The agent loop stops at docs and roadmap. It does not require visual proof, a recursive review, a commit, or a pull request.

## Outcome

- User-visible work leaves evidence under `evidence/<ticket-id>/`
- The change is reviewed in a loop until no findings remain
- After a clean review the loop commits and opens a PR
- The user is notified with the PR URL
- Git flow is trunk-based: Preview on the PR, automatic production deploy on merge to `main`
- Target after Start unification: Vite+ and Vitest browser mode ([KH-109](../backlog/KH-109-migrate-vite-plus.md), [KH-108](../backlog/KH-108-playwright-evidence.md))
- Human entry point is `plan-feature`: save `roadmap/plans/KH-XXX.md`, then launch a separate implementer with that path
- Merge stays human until [KH-110](../backlog/KH-110-enable-github-automerge.md); the implementing agent never merges

## Test plan

- Docs-only chore; no application tests

## Docs to update

- `AGENTS.md`
- `.agents/workflow.md`
- `.cursor/rules/development-loop.mdc`
- `docs/docs.md`
- `docs/stack/testing.md`

## References

- [`.agents/workflow.md`](../../.agents/workflow.md)
