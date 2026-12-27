---
name: sync-docs-roadmap
description: Updates KH Hub documentation during implementation. Does not write a local ticket file. Moving Jira status is not this skill.
---

# Sync docs

The implementer updates docs while work is in progress. Ticket state lives in Jira. This skill does not create a local ticket file and does not mark the Jira issue Finalizado.

## Docs

Update the files the change actually affects:

- [`docs/use-cases/`](../../../docs/use-cases/README.md) and the UC file, without changing confirmed scope
- Matching [`docs/features/`](../../../docs/features/) page
- [`docs/architecture/`](../../../docs/architecture/) or [`docs/stack/`](../../../docs/stack/) if design or tooling changed
- [`docs/docs.md`](../../../docs/docs.md) if high-level status, stack, or feature list changed

Write docs in English. Describe the code after the change.

## Plans

1. Keep the feature plan on the Jira work item and in the orchestrator handoff. Do not commit it to git.
2. Do not create, move, or edit a local ticket file.
3. Create follow-up Jira issues for deferred work. Do not silently expand scope.

## Done check

- Use case status matches tests (`tested` only if acceptance tests exist)
- No local ticket file was added
- No evidence, plan, or review file was committed to git
- Jira status is unchanged by this skill
