---
name: write-use-case
description: Orchestrator skill that defines or updates a KH Hub use case. Ask the human when scope is unclear. The implementer must not call this skill.
---

# Write use case

This skill belongs to the **orchestrator**. The implementer never calls it. The orchestrator must be a proposing model: effort at least `high`, minimum Grok, not Composer.

Read [`.agents/use-cases.md`](../../use-cases.md) and copy [`.agents/templates/use-case.md`](../../templates/use-case.md).

A use case is a scope contract. Draft it from the ticket, existing use cases, docs, and code. Do not invent missing product decisions. Do not use a numeric confidence score.

## Steps

1. Search [`docs/use-cases/`](../../../docs/use-cases/README.md) for an existing UC. Update it instead of creating a duplicate.
2. Assign the next free ID for the area (`UC-AUTH-001`, `UC-USER-001`, ...).
3. Draft actor, preconditions, main flow, failures, authorization, in/out of scope, and acceptance tests.
4. If any of those points is missing, ambiguous, or has more than one reasonable reading, ask the human and **stop**.
5. Ask like plan mode: name the open point, why it matters, and the realistic options when they exist. Use a structured question when the choices are known. Wait for the answer.
6. After the human answers, write or update `docs/use-cases/<area>/<id>-<slug>.md` with the confirmed scope.
7. Link the roadmap ticket and feature doc.
8. Add or update the row in [`docs/use-cases/README.md`](../../../docs/use-cases/README.md).
9. Leave status as `draft` until code exists, then `implemented`, then `tested`. The implementer may update status and test links later; it may not change actor, scope, authorization, failures, or acceptance.
10. Show the human the use case path, actor and goal, in/out of scope, authorization, and acceptance tests.

Even when every point looks explicit, the orchestrator still shows the use case and waits for human confirmation of the plan before handoff.

## When to ask the human

Ask when the draft cannot be locked from existing sources, for example:

- Who the actor is, or whether a role is in scope
- What success looks like on the happy path
- What is in or out of this ticket
- Authorization: anonymous, signed-in, admin, or tenant role
- Failure results the product must guarantee
- Acceptance criteria that would change tests or evidence
- A migration that could keep or change current behavior

Do not ask about facts already decided in the ticket, a confirmed use case, or docs the human already accepted. Do not ask the human to choose an implementation library; report library or architecture differences instead of silently adopting them.

## Rules

- Acceptance tests must be specific enough to automate.
- Private use cases must state the unauthorized result.
- Do not start implementation of new behavior without this file.
- Do not silently pick a product interpretation to keep the loop moving.
- If the human has not confirmed the use case and plan, `plan-feature` must not launch the implementer.
