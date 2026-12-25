# Feature plan — KH-XXX

- **Store:** Jira work item and orchestrator handoff. Do not commit this plan to git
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

- Attach proof to the Jira ticket, or to the pull request when that is the review record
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

The orchestrator writes this plan, writes the Jira contract, waits for human confirmation, then launches one implementer with the confirmed plan and the Jira key. The implementer follows `develop-feature`. Reviewers record the result on the pull request. The synchronizer opens the PR after a pass and uses the Jira key in the PR title. Do not create a local ticket file. Do not commit this plan to git. If Jira cannot be read, stop.
