---
name: review-practices
description: Reviews KH Hub project practices and current library guidance. Reports differences to the human or orchestrator. Does not silently adopt a new approach.
---

# Review practices

The orchestrator runs this during planning. The implementer may re-read it only to follow the confirmed plan.

## Steps

1. Read [`.agents/practices.md`](../../practices.md).
2. Read the matching pages under [`docs/stack/`](../../../docs/stack/) and [`docs/architecture/`](../../../docs/architecture/).
3. If the ticket is part of the Start migration, read [`roadmap/unify-tanstack-start.md`](../../../roadmap/unify-tanstack-start.md).
4. Look up current docs for every library API the change will use.
5. Apply the security and testing checklists in `practices.md`.
6. If current code, project docs, the confirmed plan, and library guidance differ, **report the difference**. Do not follow the target architecture, the library, or the current code by assumption.

## Output

Before coding, know:

- Which use case IDs are in scope
- Which server boundary and auth checks apply
- Which tests will prove the use case
- Which docs and roadmap files will change
- Which differences were reported and what the human confirmed

If a difference is still open, stop. Do not implement through it.
