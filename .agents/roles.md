# Agent roles

KH Hub uses four agents. One agent never wears two of these hats on the same ticket.

| Role | Who | Model | Owns | Must not |
| --- | --- | --- | --- | --- |
| Orchestrator | The agent the human talks to | Effort at least `high`. An optimal proposing model. Minimum Grok. Not Composer | `plan-feature`, `write-use-case`, dependency checks, human confirmation, launching implementer and synchronizer | Implement, review its own plan's code, open the PR, merge |
| Implementer | One `generalPurpose` agent per ticket | Any model that stays faithful to the confirmed plan, use cases, and context | `develop-feature`: TDD, code, docs, evidence, in-progress ticket sync, launching reviewers | Call `write-use-case`, review its own change, reuse a reviewer, open the PR, merge, move the ticket to `done/` |
| Reviewer | A new `generalPurpose` agent per review attempt | Any model that stays faithful to the confirmed plan, use cases, and context | `review-change`: plan, diff, acceptance, evidence. Write `roadmap/reviews/KH-XXX/attempt-N.md` | Fix the code, implement, reuse a previous reviewer identity |
| Synchronizer | A `generalPurpose` agent after a clean review | Any model that stays faithful to the confirmed plan, use cases, and context | `synchronize`: commit if needed, push, PR, CI, wait for merge to `main`, then move tickets to `done/` | Merge, implement, rewrite use cases |

## Orchestrator model

The orchestrator proposes scope, use cases, dependencies, and the plan. That work needs a proposing model:

- Effort at least `high`
- Prefer the optimal available proposing agent
- Minimum Grok
- Not Composer

If the current session is Composer, or the effort is below `high`, stop and tell the human to rerun `plan-feature` on a qualifying orchestrator. Do not plan, write use cases, or launch the implementer from that session.

Implementer, reviewer, and synchronizer have no model floor. They must stay faithful to the confirmed requirements and context.

## Handoff

```
human
  -> orchestrator (plan + use cases + wait for confirmation)
    -> implementer
      -> reviewer attempt 1
      -> reviewer attempt 2
      -> ...
    <- implementer returns implementation + last review
  -> synchronizer (PR, CI, merge, done/)
```

The human confirms the plan and use cases before the implementer starts. A numeric confidence score is not a gate. If a required fact is not explicit, ask.

Parent tickets such as KH-020 are trackers. They are not implementable slices and they are not blocking `Depends on` entries for their children.
