---
name: write-use-case
description: Defines or updates a KH Hub use case with acceptance criteria, authorization, and test mapping. Use when adding or changing user-visible behavior, migrating a flow, or when the user asks to define use cases.
---

# Write use case

Read [`.agents/use-cases.md`](../../use-cases.md) and copy [`.agents/templates/use-case.md`](../../templates/use-case.md).

## Steps

1. Search [`docs/use-cases/`](../../../docs/use-cases/README.md) for an existing UC. Update it instead of creating a duplicate.
2. Assign the next free ID for the area (`UC-AUTH-001`, `UC-USER-001`, ...).
3. Write the file at `docs/use-cases/<area>/<id>-<slug>.md`.
4. Fill actor, preconditions, main flow, failures, authorization, and acceptance tests.
5. Link the roadmap ticket and feature doc.
6. Add or update the row in [`docs/use-cases/README.md`](../../../docs/use-cases/README.md).
7. Leave status as `draft` until code exists, then `implemented`, then `tested`.

## Rules

- Acceptance tests must be specific enough to automate.
- Private use cases must state the unauthorized result.
- Do not start implementation of new behavior without this file.
