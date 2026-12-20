# Use cases

Use cases are the contract between product behavior, tests, docs, and roadmap tickets.

## Where they live

- Catalog and status: [`docs/use-cases/README.md`](../docs/use-cases/README.md)
- One file per use case: `docs/use-cases/<area>/<id>-<slug>.md`
- Template: [templates/use-case.md](templates/use-case.md)

Feature docs in `docs/features/` describe the current implementation. Use cases describe **required behavior**. Both must stay aligned.

## When to write one

Write or update a use case when a ticket:

- Adds a user or system action
- Changes authorization, validation, or failure behavior
- Migrates an existing flow (for example Hono route → server function)

Skip a new use case only for chores that do not change behavior.

## Human review

The use case is the scope contract. The orchestrator writes it. The implementer does not call `write-use-case` and does not change confirmed scope.

If actor, goal, in/out of scope, authorization, failure results, or acceptance tests are not explicit, follow [write-use-case](skills/write-use-case/SKILL.md) and ask the human before locking the file.

Do not invent the missing product decision. Do not launch an implementer, and do not start coding, until the human has confirmed the use cases and the plan. A self-scored confidence percentage is not confirmation.

## ID scheme

`UC-<AREA>-<NNN>`

| Area | Code |
| --- | --- |
| Auth | `AUTH` |
| Users | `USER` |
| Tenants | `TENANT` |
| Storage | `STOR` |
| Cache | `CACHE` |
| Email | `EMAIL` |
| App shell | `APP` |
| Public | `PUB` |
| i18n | `I18N` |
| Platform / unification | `PLAT` |

## Required sections

Use the template. At minimum:

- ID, title, status, related ticket
- Actor and goal
- Scope (in / out)
- Preconditions
- Main success flow
- Failure flows
- Authorization
- Acceptance tests

## Status values

| Status | Meaning |
| --- | --- |
| `draft` | Written, not implemented |
| `implemented` | Code exists |
| `tested` | Acceptance tests exist and pass |
| `partial` | Some flows exist; gaps remain |
| `deprecated` | Replaced; keep the file and point to the successor |

A ticket is not done while its use case is still `draft` or `implemented` without tests, unless the ticket explicitly defers tests.

## Traceability

Each use case lists:

- Roadmap ticket IDs
- Feature doc links
- Test file paths once they exist

Each implementation ticket lists the use case IDs it delivers.
