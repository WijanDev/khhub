# Linear status loop

KH work items use Todo, In Progress, In Review, and Done. There is no separate planning status. Planning uses In Progress.

Linear links a pull request from `KH-n` in the branch name or title. Commit messages and pull request titles use `KH-N`. Cloud `cursor/` branches may use lowercase `kh-n`. `KH-021` is a padded id and does not link. Do not create `kh-n` labels.

GitHub for Atlassian stays connected. This ticket leaves that GitHub app untouched. Linear is the only ticket store. Jira is not retired here.

Linear GitHub rules on team KH Hub already move a linked pull request: draft, start, and review go to In Review; merge goes to Done. This loop does not set a blocked workflow state. If a blocked state is needed later, name it Blocked.

The team has no Linear Automations. When CI fails on a linked pull request, the ticket receives no comment and the status stays unchanged.

## Status loop

| Event | Status | Trigger |
| --- | --- | --- |
| Planning starts | In Progress | The orchestrator transitions the work item if it is still Todo |
| Implementation starts | In Progress | The implementer transitions the work item if it is still Todo |
| Linked pull request opens against `main` | In Review | Linear GitHub rule, when the destination branch is `main` |
| Linked pull request merges to `main` | Done | Linear GitHub rule, when that pull request merges to `main` and no linked pull request stays open |
| CI fails on a linked pull request | unchanged | No comment. Do not transition |

Plan start does not move the work item to Done. Branch created does not move the work item to Done. A CI failure does not move the work item to Done. A merge to a branch other than `main` does not move to Done.

Agents do not mark a work item Done. Done is the merge-to-`main` Linear GitHub rule.

## Linking

Put the unpadded Linear key on:

- the branch name
- the commit message
- the pull request title

GitHub Free does not autolink Linear keys. A GitHub check named `Linear key` fails when the pull request title or a commit message has no Linear key. That check is not an autolink. It accepts an unpadded `KH-N` key and rejects a padded id such as `KH-021`. Merge commits are skipped. The check re-runs when the pull request title is edited. A pull request whose author is `dependabot[bot]` passes without a `KH-N` key. Human and other bot pull requests still need the key.

## GitHub rules

Keep these team rules on KH Hub:

1. **Planning or implementation starts → In Progress.** The agent transitions the issue. Linear GitHub rules have no planning-start event.
2. **Linked pull request opened → In Review.** Draft, start, and review go to In Review.
3. **Linked pull request merged to main → Done.** Merge goes to Done.
4. **CI failure → no comment, status unchanged.** Do not add a GitHub Actions workflow that posts a comment. Do not store a Linear API token in GitHub secrets for this rule.

Do not add a rule that moves a work item to Done on branch creation, plan start, or CI failure.

Leave Backlog, Triage, Canceled, and Duplicate. Do not create En curso, Bloqueado, Por hacer, En revisión, or Finalizado.

## Linear key check

KH-50 adds this check. [`.github/workflows/jira-key.yml`](../../.github/workflows/jira-key.yml) runs on pull requests, including title edits. [`scripts/check-jira-key.mjs`](../../scripts/check-jira-key.mjs) fails the `Linear key` check when the pull request title or a non-merge commit message has no unpadded Linear key. A pull request whose author is `dependabot[bot]` passes without a `KH-N` key. Human and other bot pull requests still need the key. This is a check, not an autolink. It is not a required status check until a later admin change adds it. KH-34 can require that check before auto-merge.

## Out of scope

- GitHub auto-merge (KH-34)
- Lint and leftover-file work (KH-27)
- Changing GitHub for Atlassian
- Retiring Jira
- Changing GitHub admin settings
