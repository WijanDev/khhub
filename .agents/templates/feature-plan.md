# Feature plan — KH-XXX

- **Path:** `roadmap/plans/<jira-key>.md`
- **Request:**
- **Ticket:** KH-XXX
- **Parent:**
- **Depends on:**
- **Branch:** `feat/KH-XXX-slug`
- **Jira:** KH-N
- **Use-case docs:** named product docs, or none for a chore
- **Orchestrator:** `plan-feature`
- **Implementer:** separate agent
- **Reviewer:** new agent per attempt
- **Synchronizer:** separate agent after a passing review

## Goal

## Scope

- In:
- Out:

## Dependencies

- Blocking tickets and whether each is in `done/`
- Cycle check

## Jira contract

- Key:
- Work type:
- Outcome:
- Acceptance criteria:

## Use-case docs

| Name | Change |
| --- | --- |
| feature or use-case name | create / update / none |

## Practices and libraries

- Differences reported:

## Tests

- Happy path:
- Authz:
- Failure:
- TDD: failing tests first

## Evidence

- `evidence/<jira-key>/`
- Strongest proof expected:

## Docs and roadmap

- 

## Open decisions

- None / list blockers
- Jira-contract questions for the human, if any
- Practices differences waiting on the human, if any

## Human confirmation

- Plan confirmed / waiting
- Jira contract confirmed / waiting

## Handoff

The orchestrator writes this file, writes the Jira contract, waits for human confirmation, then launches one implementer with this path and the Jira key. The implementer follows `develop-feature`. Reviewers write `roadmap/reviews/<jira-key>/attempt-N.md`. The synchronizer opens the PR after a pass and uses the Jira key in the PR title. Do not create a local ticket file. If Jira cannot be read, stop.
