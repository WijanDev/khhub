---
name: sync-docs-roadmap
description: Updates KH Hub documentation and in-progress roadmap state during implementation. Moving a ticket to done is the synchronizer's job after merge to main.
---

# Sync docs and roadmap

The implementer updates docs and keeps the ticket aligned while work is in progress. The synchronizer moves the ticket to `done/` after merge.

## Docs

Update the files the change actually affects:

- [`docs/use-cases/`](../../../docs/use-cases/README.md) and the UC file, without changing confirmed scope
- Matching [`docs/features/`](../../../docs/features/) page
- [`docs/architecture/`](../../../docs/architecture/) or [`docs/stack/`](../../../docs/stack/) if design or tooling changed
- [`docs/docs.md`](../../../docs/docs.md) if high-level status, stack, or feature list changed

Write docs in English. Describe the code after the change.

## Roadmap during implementation

1. Edit the ticket: status line, outcome, references, use case IDs, and `roadmap/plans/KH-XXX.md`.
2. Keep the ticket in `in-progress/` until the synchronizer sees the merge to `main`.
3. Update the tables in [`roadmap/roadmap.md`](../../../roadmap/roadmap.md).
4. Keep the feature plan at `roadmap/plans/KH-XXX.md`.
5. Create follow-up tickets for deferred work. Do not silently expand scope.

## Done check

- Ticket path, status line, and `roadmap.md` agree
- Use case status matches tests (`tested` only if acceptance tests exist)
- `done/` happens only after merge, in [synchronize](../synchronize/SKILL.md)
