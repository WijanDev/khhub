---
name: write-use-case
description: Orchestrator skill that defines or updates KH Hub product use-case documentation. Ask the human when required behavior is unclear. The implementer must not call this skill.
---

# Write use case

This skill belongs to the **orchestrator**. The implementer never calls it. The orchestrator must be a proposing model: effort at least `high`, minimum Grok, not Composer.

Read [`.agents/use-cases.md`](../../use-cases.md) and copy [`.agents/templates/use-case.md`](../../templates/use-case.md).

A use-case file is product documentation for required behavior. The live ticket contract is the Linear issue written with [write-linear-ticket](../write-linear-ticket/SKILL.md). Draft the doc from the Linear contract, existing use-case docs, feature docs, and code. Do not invent missing product decisions. Do not use a numeric confidence score. Do not put ticket identifiers or Linear keys into `docs/`.

## Steps

1. Search [`docs/use-cases/`](../../../docs/use-cases/README.md) for an existing UC. Update it instead of creating a duplicate.
2. Assign the next free ID for the area (`UC-AUTH-001`, `UC-USER-001`, ...).
3. Draft actor, preconditions, main flow, failures, authorization, in/out of scope, and acceptance tests.
4. If any of those points is missing, ambiguous, or has more than one reasonable reading, ask the human and **stop**.
5. Ask like plan mode: name the open point, why it matters, and the realistic options when they exist. Use a structured question when the choices are known. Wait for the answer.
6. After the human answers, write or update `docs/use-cases/<area>/<id>-<slug>.md`. Name the file by use-case name.
7. Link the named feature doc. Do not add a ticket id or Linear key to the product doc.
8. Add or update the row in [`docs/use-cases/README.md`](../../../docs/use-cases/README.md).
9. Leave status as `draft` until code exists, then `implemented`, then `tested`. The implementer may update status and test links later; it may not change actor, scope, authorization, failures, or acceptance.
10. Show the human the use-case path, actor and goal, in/out of scope, authorization, and acceptance tests.

The implementation gate is the human-confirmed Linear contract and plan, not this product doc.

## When to ask the human

Ask when the draft cannot be locked from existing sources, for example:

- Who the actor is, or whether a role is in scope
- What success looks like on the happy path
- What is in or out of this ticket
- Authorization: anonymous, signed-in, admin, or tenant role
- Failure results the product must guarantee
- Acceptance criteria that would change tests or evidence
- A migration that could keep or change current behavior

Do not ask about facts already decided in the confirmed Linear contract or in docs the human already accepted. Do not ask the human to choose an implementation library; report library or architecture differences instead of silently adopting them.

## Rules

- Acceptance tests must be specific enough to automate.
- Private use cases must state the unauthorized result.
- Do not start implementation of new behavior without a confirmed Linear contract.
- Do not silently pick a product interpretation to keep the loop moving.
- If the human has not confirmed the Linear contract and plan, `plan-feature` must not launch the implementer.
- Link from the Linear issue to the named product doc. Do not write ticket identifiers into `docs/`.
