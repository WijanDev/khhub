# Write Jira ticket reference

Look up current Jira Cloud and Atlassian MCP schemas at write time. The names below were read from the live `KH` project and current docs on 2026-12-20. Re-check them before creating or editing a work item.

## Sources

- Jira Cloud Platform REST API v3, create issue: https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issues/#api-rest-api-3-issue-post
- Jira Cloud Platform REST API v3, create issue link: https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-links/
- Jira Cloud Platform REST API v3, issue link types: https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-link-types/
- Site: https://wijandev.atlassian.net
- Project key: `KH`

## Live work types on `KH`

| Name | Id | Use |
| --- | --- | --- |
| `Epic` | `10001` | Parent tracker |
| `Tarea` | `10003` | Chore or spike |
| `Historia` | `10004` | Behavior work |
| `Subtask` | `10002` | Present on the project; outside this writing contract |

Create-field metadata for `Epic`, `Historia`, and `Tarea` includes REST fields `summary`, `description`, `issuetype`, `labels`, `project`, and `priority`. `Historia` and `Tarea` also expose `parent`. `Epic` does not.

## MCP names observed at implementation

Re-read the live tool schema before each write. On 2026-12-20 the Atlassian MCP used:

| Action | Tool | Fields |
| --- | --- | --- |
| Create | `createJiraIssue` | `cloudId`, `projectKey`, `summary`, `issueType`, `description`, `labels`, `parent`, `priority` |
| Edit | `editJiraIssue` | `cloudId`, `issueIdOrKey`, `fields` as `{name\|id\|key, value}` entries; `labels` replaces the full list |
| Link | `createJiraIssueLink` | `cloudId`, `linkType`, `inwardIssue`, `outwardIssue` |
| Read | `getJiraIssue` | `cloudId`, `issueIdOrKey` |

REST create uses `fields.issuetype`. MCP create uses `issueType`. Pass the live work-type name: `Epic`, `Historia`, or `Tarea`.

`createJiraIssueLink` with `linkType` `Blocks`: `inwardIssue` blocks `outwardIssue`. If `KH-51` depends on `KH-50`, then `inwardIssue` is `KH-50` and `outwardIssue` is `KH-51`.

Site link type `Blocks` has inward `is blocked by` and outward `blocks`.

## Summary, label, and description template

- Summary: `KH-50 — title`
- Label: `kh-50`
- Description sections, in order:
  1. Jira key
  2. Outcome
  3. In scope / out of scope
  4. Constraints
  5. Prior decisions
  6. Acceptance criteria
  7. Definition of Done pointer

Historia items also include:

`As a [actor], I want [goal] so that [reason]`

## Sample Historia

Work type: `Historia`  
Summary: `KH-50 — View own profile`  
Label: `kh-50`

```
**Jira key:** KH-50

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

Follow the KH Hub development loop: tests, evidence, docs, independent review, pull request, CI, and merge to main. GitHub auto-merge completes low and medium risk pull requests after the required checks are green and no review requests changes. Sensitive paths still need a human merge.
```

## Sample Tarea

Work type: `Tarea`  
Summary: `KH-51 — Add a process writing skill`  
Label: `kh-51`

```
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

Follow the KH Hub development loop: tests, evidence, docs, independent review, pull request, CI, and merge to main. GitHub auto-merge completes low and medium risk pull requests after the required checks are green and no review requests changes. Sensitive paths still need a human merge.
```

## Ready and Done

Ready gate: actor, goal, in/out of scope, authorization when private, acceptance criteria, dependencies.

Done gate: tests, evidence, docs, independent review, pull request, CI, and merge to main. GitHub auto-merge completes low and medium risk pull requests after the required checks are green and no review requests changes. Sensitive paths still need a human merge.
