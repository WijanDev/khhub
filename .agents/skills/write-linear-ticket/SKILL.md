---
name: write-linear-ticket
description: Orchestrator skill that writes or updates a KH Hub Linear issue as an implementable spec. Ask the human when acceptance criteria or definitions are ambiguous. The implementer must not invent ticket scope.
---

# Write Linear ticket

This skill belongs to the **orchestrator**. The implementer never invents ticket scope. The orchestrator must be a proposing model: effort at least `high`, minimum Grok, not Composer.

The orchestrator defines the contract with the human and writes that contract to the Linear issue. Later agents receive the **Linear key**, not a roadmap id.

Read [reference.md](reference.md) for the ticket template, sample Story and Task bodies, and source links.

Look up current Linear MCP schemas at write time. Do not rely on memory for MCP field names.

## Project contract

| Item | Value |
| --- | --- |
| Workspace | `kingdom-hall-hub` |
| Team | KH Hub (`KH`) |
| Labels | `Story` for behavior work, `Task` for chores and spikes |
| Ticket id | Linear key only (`KH-43`) |
| Title | `KH-43 — title` |
| Labels rule | Do not create `kh-n` labels |
| Dependencies | `blocks` relations for `Depends on` |
| Ticket text | English |

Use `Story` for behavior work and `Task` for chores and spikes. Parent trackers are Linear projects, such as [KH-4](https://linear.app/kingdom-hall-hub/project/kh-020-unify-the-app-on-tanstack-start-3889be84577e) and [KH-74](https://linear.app/kingdom-hall-hub/project/kh-74-congregation-modules-epic-bf5feeaade30). Do not create `kh-n` labels. Linear links a pull request from `KH-n` in the branch name or title.

The only ticket id is the Linear key. Do not put a roadmap id in the title, label, description, or handoff.

## Description sections

Write these sections on every issue:

1. Ticket key
2. Outcome
3. In scope / out of scope
4. Constraints
5. Prior decisions
6. Acceptance criteria
7. Definition of Done pointer

A `Story` also includes the user-story form:

`As a [actor], I want [goal] so that [reason]`

## Acceptance criteria

Each criterion is independent, outcome-focused, and measurable where needed. Use Given/When/Then when that form makes the check unambiguous.

A reviewer must be able to check the issue without guessing missing product decisions.

## Ready gate

Do not hand an issue to an implementer until it has:

- Actor
- Goal
- In scope and out of scope
- Authorization when the work is private
- Acceptance criteria
- Dependencies

Ready is a KH Hub gate. Scrum Guide 2020 defines Definition of Done and does not define Definition of Ready.

## Done gate

Done is the KH Hub loop already in force: tests, evidence, docs, independent review, pull request, CI, and merge to `main`. GitHub auto-merge completes low and medium risk pull requests after the required checks are green and no review requests changes. Sensitive paths still need a human merge. Point the issue at that loop. Do not invent a second Done list. Agents do not mark Done.

## Steps

1. Read the human request, existing `KH` issues, [`docs/docs.md`](../../../docs/docs.md), and related feature or use-case docs. Documentation is named by feature or use-case name. Do not look up docs by Linear key, and do not put Linear keys into `docs/`.
2. Choose the label: `Story` or `Task`.
3. Look up current MCP tool schemas. Confirm the live names for title, description, labels, parent, and `blocks` relations.
4. Draft the title, description sections, and `Depends on` links. Do not invent a Linear key.
5. If actor, goal, in/out of scope, authorization, dependencies, acceptance criteria, or definitions are missing, ambiguous, or have more than one reasonable reading, ask the human and **stop**.
6. Ask like plan mode: name the open point, why it matters, and the realistic options when they exist. Wait for the answer.
7. After the human confirms, create a new issue or update the existing one. Use only the Linear key as the ticket id.
8. For a **new** item, read the key Linear returns. Then finalize that same item: title `KH-N — title`, and the ticket-key section in the description. Do not create a `kh-n` label. For an **existing** item, use its known key and keep those fields aligned.
9. Verify the title and description key on the written item before handoff.
10. For each `Depends on` key, create a `blocks` relation so the dependency blocks this issue.
11. Link named product docs from the Linear issue when a feature or use-case doc exists. Do not put the Linear key into `docs/`.
12. Show the human the Linear key, label, outcome, in/out of scope, and acceptance criteria. Wait for confirmation before later agents start.
13. Hand later agents the Linear key.

Even when every point looks explicit, the orchestrator still shows the issue and waits for human confirmation before handoff.

## When to ask the human

Ask when the draft cannot be locked from existing sources, for example:

- Who the actor is, or whether a role is in scope
- What success looks like
- What is in or out of this ticket
- Authorization for private work
- Acceptance criteria that would change tests or evidence
- A definition of Ready, Done, or another term the ticket relies on
- A dependency that is unclear

Do not ask about facts already decided in a confirmed issue or in docs the human already accepted. Do not silently pick a product interpretation to keep the loop moving.

## Rules

- The orchestrator owns this skill. The implementer does not invent ticket scope.
- Ticket text stays English.
- Use only the Linear key. Local ticket files are retired. Do not create one.
- Do not create `kh-n` labels.
- If Linear cannot be read or written, stop. Do not invent a local ticket.
- Documentation stays in `docs/docs.md`, `docs/features/`, and `docs/use-cases/`, named by feature or use-case name.
- `docs/use-cases/` stays product documentation. The live ticket contract is the Linear issue.
- Do not set timeline dates, board configuration, or Plans from this skill.
- Keep secrets out of the issue.
- Workflow names used by the loop are Todo, In Progress, In Review, and Done.
