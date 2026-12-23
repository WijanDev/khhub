# Jira status automation

KH work items use the statuses that already exist: Por hacer, En curso, En revisión, Bloqueado, and Finalizado. There is no separate planning status. Planning uses En curso.

GitHub for Atlassian stays connected to `WijanDev/khhub`. A branch, commit message, or pull request title that contains the unpadded Jira key links that work item. Commit messages and pull request titles use `KH-N`. Cloud `cursor/` branches may use lowercase `kh-n`. `KH-021` is a padded id and does not link.

KHHub is team-managed, so GitHub events move status through Jira Automation DevOps triggers. Company-managed workflow triggers are unused. This loop does not set Bloqueado.

## Status loop

| Event | Status | Trigger |
| --- | --- | --- |
| Planning starts | En curso | The orchestrator transitions the work item. Jira Automation has no planning-start DevOps trigger |
| Implementation starts | En curso | Jira Automation **Branch created**, when the branch name contains `KH-N`. If the work item is still Por hacer, the implementer also transitions it to En curso |
| Linked pull request opens against `main` | En revisión | Jira Automation **Pull request created**, when `{{pullRequest.destinationBranch}}` is `main` |
| Linked pull request merges to `main` and `development[pullrequests].open = 0` | Finalizado | Jira Automation **Pull request merged**, when `{{pullRequest.destinationBranch}}` is `main` |

Plan start does not move the work item to Finalizado. Branch created does not move the work item to Finalizado. A CI failure does not move the work item to Finalizado. KH-49 comments on a CI failure and leaves the status unchanged. A merge to a branch other than `main` does not move to Finalizado.

Agents do not mark a work item Finalizado. Finalizado is the merge-to-`main` Automation rule.

## Linking

Put the unpadded Jira key on:

- the branch name
- the commit message
- the pull request title

GitHub Free does not autolink Jira keys. KH-50 is the later failing check when the pull request title or commit message has no Jira key. This feature does not add that check.

## Automation rules

Keep these project rules enabled on KH:

1. **KH branch created → En curso.** Trigger: Branch created. Condition: `{{branch.name}}` contains a `KH-` work item key. Action: transition to En curso when the status is Por hacer. Do not transition to Finalizado.
2. **KH pull request opened → En revisión.** Trigger: Pull request created. Condition: destination branch is `main`. Action: transition to En revisión.
3. **KH pull request merged to main → Finalizado.** Trigger: Pull request merged. Conditions: destination branch is `main`, and JQL `development[pullrequests].open = 0`. Action: transition to Finalizado.
4. **No status rule on Build failed.** A failed build leaves the status unchanged.

Do not add a rule that moves a work item to Finalizado on branch creation, plan start, or CI failure.

## Out of scope

- Commenting on CI failure (KH-49)
- Requiring the Jira key with a GitHub check (KH-50)
- GitHub auto-merge
- Smart commits as the primary status path
- Installing GitHub for Atlassian again
