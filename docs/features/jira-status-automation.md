# Jira status automation

KH work items use the statuses that already exist: Por hacer, En curso, En revisión, Bloqueado, and Finalizado. There is no separate planning status. Planning uses En curso.

GitHub for Atlassian stays connected to `WijanDev/khhub`. A branch, commit message, or pull request title that contains the unpadded Jira key links that work item. Commit messages and pull request titles use `KH-N`. Cloud `cursor/` branches may use lowercase `kh-n`. `KH-021` is a padded id and does not link.

KHHub is team-managed, so GitHub events move status through Jira Automation DevOps triggers. Company-managed workflow triggers are unused. This loop does not set Bloqueado.

GitHub Actions workflow runs appear as builds on the linked work item. When a linked build fails, Jira Automation comments on the KH work item and does not change its status.

## Status loop

| Event | Status | Trigger |
| --- | --- | --- |
| Planning starts | En curso | The orchestrator transitions the work item. Jira Automation has no planning-start DevOps trigger |
| Implementation starts | En curso | Jira Automation **Branch created**, when the branch name contains `KH-N`. If the work item is still Por hacer, the implementer also transitions it to En curso |
| Linked pull request opens against `main` | En revisión | Jira Automation **Pull request created**, when `{{pullRequest.destinationBranch}}` is `main` |
| Linked pull request merges to `main` and `development[pullrequests].open = 0` | Finalizado | Jira Automation **Pull request merged**, when `{{pullRequest.destinationBranch}}` is `main` |
| CI fails on a linked pull request | unchanged | Jira Automation **Build failed**. Comment on work item. Do not transition |

Plan start does not move the work item to Finalizado. Branch created does not move the work item to Finalizado. A CI failure does not move the work item to Finalizado. KH-49 comments on a CI failure and leaves the status unchanged. A merge to a branch other than `main` does not move to Finalizado.

Agents do not mark a work item Finalizado. Finalizado is the merge-to-`main` Automation rule.

## Linking

Put the unpadded Jira key on:

- the branch name
- the commit message
- the pull request title

GitHub Free does not autolink Jira keys. A GitHub check named `Jira key` fails when the pull request title or a commit message has no Jira key. That check is not an autolink. It accepts an unpadded `KH-N` key and rejects a padded id such as `KH-021`. Merge commits are skipped. The check re-runs when the pull request title is edited. A pull request whose author is `dependabot[bot]` passes without a `KH-N` key. Human and other bot pull requests still need the key.

GitHub for Atlassian links a GitHub Actions build to a work item when that key is on a related commit. The **Build failed** trigger then has `{{build.name}}`, `{{build.state}}`, `{{build.url}}`, and `{{build.refs}}`.

## Automation rules

Keep these project rules enabled on KH:

1. **KH branch created → En curso.** Trigger: Branch created. Condition: `{{branch.name}}` contains a `KH-` work item key. Action: transition to En curso when the status is Por hacer. Do not transition to Finalizado.
2. **KH pull request opened → En revisión.** Trigger: Pull request created. Condition: destination branch is `main`. Action: transition to En revisión.
3. **KH pull request merged to main → Finalizado.** Trigger: Pull request merged. Conditions: destination branch is `main`, and JQL `development[pullrequests].open = 0`. Action: transition to Finalizado.
4. **No status rule on Build failed.** A failed build leaves the status unchanged.
5. **KH build failed → comment, status unchanged.** Trigger: Build failed. Action: Comment on work item. Comment text:

```
CI failed on a linked pull request.
Build: {{build.name}}
State: {{build.state}}
URL: {{build.url}}
Refs: {{build.refs}}
The work item status is unchanged.
```

Do not transition. Do not move the work item to Finalizado. Do not add a GitHub Actions workflow that posts this comment. Do not store a Jira API token in GitHub secrets for this rule.

Do not add a rule that moves a work item to Finalizado on branch creation, plan start, or CI failure.

## Jira key check

KH-50 adds this check. [`.github/workflows/jira-key.yml`](../../.github/workflows/jira-key.yml) runs on pull requests, including title edits. [`scripts/check-jira-key.mjs`](../../scripts/check-jira-key.mjs) fails the `Jira key` check when the pull request title or a non-merge commit message has no unpadded Jira key. A pull request whose author is `dependabot[bot]` passes without a `KH-N` key. Human and other bot pull requests still need the key. This is a check, not an autolink. It is not a required status check until a later admin change adds it. KH-34 can require that check before auto-merge.

## Out of scope

- GitHub auto-merge (KH-34)
- Lint and leftover-file work (KH-27)
- Smart commits as the primary status path
- Installing GitHub for Atlassian again
- Changing GitHub admin settings
