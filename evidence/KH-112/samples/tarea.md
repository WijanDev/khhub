Work type: Tarea
Summary: KH-51 — Add a process writing skill
Label: kh-51

**Jira key:** KH-51

## Outcome

The orchestrator can write a KH Hub chore as a Jira work item with outcome, scope, and testable acceptance criteria.

## Scope

- In: skill file, template, and docs registration
- Out: deleting local roadmap tickets

## Constraints

- Process and docs only
- Ticket text stays English

## Prior decisions

- The only ticket id is the Jira key

## Acceptance criteria

- Given an orchestrator writing a chore, when it follows write-jira-ticket, then the Tarea uses only the Jira key and includes outcome, in/out of scope, and testable acceptance criteria
- Given ambiguous acceptance criteria, when the orchestrator drafts the Tarea, then it stops and asks the human

## Definition of Done

Follow the KH Hub development loop: tests, evidence, docs, independent review, pull request, CI, and human merge.
