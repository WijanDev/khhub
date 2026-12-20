---
name: review-practices
description: Reviews KH Hub project practices and current industry or library guidance before implementation. Use when starting a ticket, choosing an architecture approach, or when the user asks to check best practices.
---

# Review practices

## Steps

1. Read [`.agents/practices.md`](../../practices.md).
2. Read the matching pages under [`docs/stack/`](../../../docs/stack/) and [`docs/architecture/`](../../../docs/architecture/).
3. If the ticket is part of the Start migration, read [`roadmap/unify-tanstack-start.md`](../../../roadmap/unify-tanstack-start.md).
4. Look up current docs for every library API the change will use.
5. Apply the security and testing checklists in `practices.md`.
6. If the industry-recommended approach differs from the current code, follow the target architecture unless the user says otherwise.

## Output

Before coding, know:

- Which use case IDs are in scope
- Which server boundary and auth checks apply
- Which tests will prove the use case
- Which docs and roadmap files will change
