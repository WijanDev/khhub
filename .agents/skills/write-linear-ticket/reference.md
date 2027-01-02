# Write Linear ticket reference

Look up current Linear MCP schemas at write time. The names below were read from the live `KH` team and current docs on 2027-01-01. Re-check them before creating or editing an issue.

## Sources

- Workspace: https://linear.app/kingdom-hall-hub
- Team: KH Hub, identifier `KH`
- Team overview: https://linear.app/kingdom-hall-hub/team/KH/overview
- Issue URLs follow `https://linear.app/kingdom-hall-hub/issue/KH-n/...`
- Project KH-4: https://linear.app/kingdom-hall-hub/project/kh-020-unify-the-app-on-tanstack-start-3889be84577e
- Project KH-74: https://linear.app/kingdom-hall-hub/project/kh-74-congregation-modules-epic-bf5feeaade30

## Live labels on `KH`

| Name | Use |
| --- | --- |
| `Story` | Behavior work |
| `Task` | Chore or spike |
| `Subtask` | Present on the team; outside this writing contract |

Do not create `kh-n` labels. Existing imported `kh-n` labels may remain on old issues. New issues do not get a new `kh-n` label.

## MCP names observed at implementation

Re-read the live tool schema before each write. On 2027-01-01 the Linear MCP used:

| Action | Tool | Fields |
| --- | --- | --- |
| Create | `CreateIssue` | `title`, `description`, `team`, `labels`, `state`, `parent`, `relationships` |
| Edit | `UpdateIssue` | `issue`, `title`, `description`, `labels`, `state`, `issueRelations` |
| Read | `RetrieveEntities` | `entities` with `{ type: "Issue", id: "KH-n" }` |
| List | `ListIssues` | `view`, `filter` |

`CreateIssue` and `UpdateIssue` can set `relationships` / `issueRelations` with `isBlockedBy` so a dependency blocks this issue.

## Title and description template

- Title: `KH-50 — title`
- Do not create label `kh-50`
- Description sections, in order:
  1. Ticket key
  2. Outcome
  3. In scope / out of scope
  4. Constraints
  5. Prior decisions
  6. Acceptance criteria
  7. Definition of Done pointer

Story items also include:

`As a [actor], I want [goal] so that [reason]`

## Sample Story

Label: `Story`  
Title: `KH-50 — View own profile`

```
**Ticket key:** KH-50

## Outcome

A signed-in member can open their own profile and see the details stored for them.

## User story

As a signed-in member, I want to open my profile so that I can check the details stored about me.

## Scope

- In: read the signed-in member's own profile
- Out: editing another member's profile

## Constraints

- Authorization stays on the server boundary
- Ticket text stays English

## Prior decisions

- Documentation lives under docs/ and is named by feature or use-case name

## Acceptance criteria

- Given a signed-in member, when they open their profile, then they see their own stored details
- Given an anonymous visitor, when they request the profile, then the server rejects the request

## Definition of Done

Follow the KH Hub development loop: tests, evidence, docs, independent review, pull request, CI, and merge to main. GitHub auto-merge completes low and medium risk pull requests after the required checks are green and no review requests changes. Sensitive paths still need a human merge. Agents do not mark Done.
```

## Sample Task

Label: `Task`  
Title: `KH-51 — Add a process writing skill`

```
**Ticket key:** KH-51

## Outcome

The orchestrator can write a KH Hub chore as a Linear issue with outcome, scope, and testable acceptance criteria.

## Scope

- In: skill file, template, and docs registration
- Out: deleting local roadmap tickets

## Constraints

- Process and docs only
- Ticket text stays English

## Prior decisions

- The only ticket id is the Linear key

## Acceptance criteria

- Given an orchestrator writing a chore, when it follows write-linear-ticket, then the Task uses only the Linear key and includes outcome, in/out of scope, and testable acceptance criteria
- Given ambiguous acceptance criteria, when the orchestrator drafts the Task, then it stops and asks the human

## Definition of Done

Follow the KH Hub development loop: tests, evidence, docs, independent review, pull request, CI, and merge to main. GitHub auto-merge completes low and medium risk pull requests after the required checks are green and no review requests changes. Sensitive paths still need a human merge. Agents do not mark Done.
```

## Ready and Done

Ready gate: actor, goal, in/out of scope, authorization when private, acceptance criteria, dependencies.

Done gate: tests, evidence, docs, independent review, pull request, CI, and merge to main. GitHub auto-merge completes low and medium risk pull requests after the required checks are green and no review requests changes. Sensitive paths still need a human merge. Agents do not mark Done.
