---
name: sync-docs-roadmap
description: Updates KH Hub documentation and roadmap tickets as part of a development change. Use when finishing implementation, moving ticket status, or when docs or roadmap would otherwise drift from the code.
---

# Sync docs and roadmap

Every development process includes this step. Do not leave it for later.

## Docs

Update the files the change actually affects:

- [`docs/use-cases/`](../../../docs/use-cases/README.md) and the UC file
- Matching [`docs/features/`](../../../docs/features/) page
- [`docs/architecture/`](../../../docs/architecture/) or [`docs/stack/`](../../../docs/stack/) if design or tooling changed
- [`docs/docs.md`](../../../docs/docs.md) if high-level status, stack, or feature list changed

Write docs in English. Describe the code after the change.

## Roadmap

1. Edit the ticket: status line, outcome, references, use case IDs, and `roadmap/plans/KH-XXX.md`.
2. Move the ticket file into the folder that matches status: `backlog/`, `todo/`, `in-progress/`, `blocked/`, or `done/`.
3. Update the tables in [`roadmap/roadmap.md`](../../../roadmap/roadmap.md).
4. Keep the feature plan at `roadmap/plans/KH-XXX.md`.
5. Create follow-up tickets for deferred work.

## Done check

- Ticket path, status line, and `roadmap.md` agree
- Use case status matches tests (`tested` only if acceptance tests exist)
- No stale “Hono API” description remains on a page that the change replaced
