# Feature plan — KH-XXX

- **Store:** Linear issue and orchestrator handoff. Do not commit this plan to git
- **Request:**
- **Ticket:** KH-XXX
- **Parent:**
- **Depends on:**
- **Branch:** `feat/KH-XXX-slug`
- **Linear:** KH-N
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

- Blocking tickets and whether each is Done
- Cycle check

## Linear contract

- Key:
- Label:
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

- Put proof on the pull request linked to the Linear issue
- Strongest proof expected:

## Docs and roadmap

- 

## Open decisions

- None / list blockers
- Linear-contract questions for the human, if any
- Practices differences waiting on the human, if any

## Human confirmation

- Plan confirmed / waiting
- Linear contract confirmed / waiting

## Handoff

The orchestrator writes this plan, writes the Linear contract, waits for human confirmation, then launches one implementer with the confirmed plan and the Linear key. The implementer follows `develop-feature`. Reviewers record the result on the pull request. The synchronizer opens the PR after a pass and uses the Linear key in the PR title. Do not create a local ticket file. Do not commit this plan to git. If Linear cannot be read, stop.
