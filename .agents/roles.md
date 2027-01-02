# Agent roles

KH Hub uses four agents. One agent never wears two of these hats on the same ticket.

| Role | Who | Model | Owns | Must not |
| --- | --- | --- | --- | --- |
| Orchestrator | The agent the human talks to | Effort at least `high`. An optimal proposing model. Minimum Grok. Not Composer | `plan-feature`, `write-linear-ticket`, `write-use-case`, dependency checks, human confirmation, launching implementer and synchronizer | Implement, review its own plan's code, open the PR, merge |
| Implementer | One `generalPurpose` agent per ticket | Any model that stays faithful to the confirmed plan, Linear contract, and context | `develop-feature`: TDD, code, docs, evidence, launching reviewers | Call `write-use-case`, invent ticket scope, create a local ticket file, review its own change, reuse a reviewer, open the PR, merge, mark Done |
| Reviewer | A new `generalPurpose` agent per review attempt | Any model that stays faithful to the confirmed plan, Linear contract, and context | `review-change`: plan, diff, acceptance, evidence. Return the result to the implementer, then record it on the pull request once that pull request exists | Fix the code, implement, reuse a previous reviewer identity, commit a review file |
| Synchronizer | A `generalPurpose` agent after a clean review | Any model that stays faithful to the confirmed plan, Linear contract, and context | `synchronize`: commit if needed, push, PR, CI, wait for merge to `main`. Do not mark Done | Merge, implement, rewrite the Linear contract, mark Done |

## Implementer

A green Sonar quality gate is not enough. The change must have 0 Sonar issues and at least 80% code coverage.

If CI fails, or Sonar has any issue, or coverage is under 80%, the implementer keeps iterating.

## Reviewer

When CI on the pull request head has already passed, the independent reviewer does not rerun the full test suite or the build. The reviewer checks the diff, the ticket, and that CI and the Sonar quality gate passed. If CI is red, the pull request is not accepted.

A green Sonar quality gate is not enough. The change must have 0 Sonar issues and at least 80% code coverage.

The reviewer reviews nothing until CI has passed, Sonar has 0 issues, and coverage is at least 80%.

## Orchestrator model

The orchestrator proposes scope, the Linear contract, dependencies, and the plan. That work needs a proposing model:

- Effort at least `high`
- Prefer the optimal available proposing agent
- Minimum Grok
- Not Composer

If the current session is Composer, or the effort is below `high`, stop and tell the human to rerun `plan-feature` on a qualifying orchestrator. Do not plan, write the Linear contract, or launch the implementer from that session.

Implementer, reviewer, and synchronizer have no model floor. They must stay faithful to the confirmed requirements and context.

## Handoff

```
human
  -> orchestrator (plan + Linear contract + wait for confirmation)
    -> implementer
      -> reviewer attempt 1
      -> reviewer attempt 2
      -> ...
    <- implementer returns implementation + last review
  -> synchronizer (PR, CI, merge)
```

The human confirms the plan and Linear contract before the implementer starts. Later agents receive the Linear key and load the issue from Linear. If Linear cannot be read, stop. Do not invent a local ticket file. A numeric confidence score is not a gate. If a required fact is not explicit, ask.

Parent tickets such as [KH-4](https://linear.app/kingdom-hall-hub/project/kh-020-unify-the-app-on-tanstack-start-3889be84577e) are trackers. Congregation modules are tracked as [KH-74](https://linear.app/kingdom-hall-hub/project/kh-74-congregation-modules-epic-bf5feeaade30). They are not implementable slices and they are not blocking `Depends on` entries for their children.
