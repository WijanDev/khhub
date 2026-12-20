# KH-112 — Add a skill that writes Jira tickets with acceptance criteria

- **Status:** in-progress
- **Priority:** P1
- **Area:** tooling
- **Depends on:** KH-107
- **Use cases:** none (chore: process setup)
- **Plan:** `roadmap/plans/KH-112.md`
- **Jira:** [KH-43](https://wijandev.atlassian.net/browse/KH-43)

## Problem

KH Hub now has Jira project `KH` on `https://wijandev.atlassian.net`, but agents have no skill for writing a work item. Current Jira descriptions are short summaries. They do not carry outcome, in/out of scope, constraints, or testable acceptance criteria. Local tickets still live under `roadmap/`, and `AGENTS.md` still treats that folder as the ticket store.

The only ticket id is the Jira key (`KH-43` for this ticket). Roadmap ids such as `KH-112` stop being the identifier.

## Outcome

- Orchestrator skill `.agents/skills/write-jira-ticket/SKILL.md` writes or updates a `KH` work item
- Each work item is a spec: summary, outcome, scope, constraints, prior decisions, and acceptance criteria
- The orchestrator defines the contract with the human, writes it to Jira, and later agents receive the Jira key
- Acceptance criteria are clear, independent, outcome-focused, and testable
- Historia items use the user-story form; chores and spikes use `Tarea`; parent trackers use `Epic`
- The skill points at KH Hub Definition of Ready and Definition of Done
- Ticket text stays English
- `AGENTS.md` defines the documentation path under `docs/`
- Documentation uses feature or use-case names, not Jira keys
- This ticket does not delete local `roadmap/` tickets

## Test plan

- Docs-only chore; no application tests
- Review the skill against one sample Historia and one sample Tarea
- Run `npm test` to confirm the existing suite still passes

## Evidence

- `evidence/KH-112/`

## Plan

- `roadmap/plans/KH-112.md`

## Docs to update

- `AGENTS.md`
- `.agents/README.md`
- `.agents/workflow.md`
- `.agents/practices.md`
- `docs/docs.md`

## References

- Jira: project `KH`, site `https://wijandev.atlassian.net`, work item `KH-43`
- [`.agents/skills/write-use-case/SKILL.md`](../../.agents/skills/write-use-case/SKILL.md)
- [`.agents/templates/ticket.md`](../../.agents/templates/ticket.md)
- [`.agents/templates/use-case.md`](../../.agents/templates/use-case.md)

## Notes

- Plan confirmed. Implementation started on branch `feat/KH-43-write-jira-tickets`.
- Local tickets stay until KH-114. Existing `KH` work items are not rewritten here.
