# Git flow

Status: **adopted**.

KH Hub uses a trunk-based flow. `main` is the live integration line. Public hosting and deploy work stay parked until the local app is stable and secure.

## Branches

| Ref | Role |
| --- | --- |
| `main` | Only long-lived branch. GitHub default branch and live integration line |
| `feat/KH-<linear-key>-slug` | One Linear issue, one branch, opened from `main` |

```
feat/KH-<linear-key>-slug
        |
        v
   pull request  →  required checks
        |
        +-- sensitive path → human merge
        |
        +-- low or medium risk, checks green, no failing review → GitHub auto-merge
        |
        v
      main
```

## Rules

- Open ticket work on `feat/KH-<linear-key>-slug` from `main`
- Put the unpadded Linear key on the branch name, the commit message, and the pull request title so Linear links the issue from `KH-n` in the branch name or title. Commit messages and pull request titles use `KH-N`. Cloud `cursor/` branches may use lowercase `kh-n`. `KH-021` does not link. Do not create `kh-n` labels
- The `Linear key` check fails when the pull request title or a commit message has no unpadded Linear key. A pull request whose author is `dependabot[bot]` passes without a `KH-N` key. Human and other bot pull requests still need the key. GitHub Free does not autolink. This is a check, not an autolink
- The synchronizer commits if needed, pushes, and opens a PR against `main`
- Fill the pull request body from the repository template [`.github/pull_request_template.md`](../.github/pull_request_template.md). The filled body includes the Linear issue and how to test
- No agent merges its own pull request, and no agent runs `gh pr merge`
- GitHub auto-merge queues a low or medium risk pull request and merges it after the required checks are green and no review requests changes
- Nobody can bypass the required checks
- Sensitive paths still need a human merge: auth and session, D1 migrations, `.github/workflows/**`, Wrangler and secrets config, and agent permissions and branch rules
- Evidence presence is not a required check. Ticket proof stays on the pull request linked to the Linear issue
- Do not commit ticket evidence, feature plans, or review files. Put future evidence on the pull request linked to the Linear issue
- Planning starts: move the issue to In Progress. Implementation starts: move it to In Progress if it is still Todo
- A linked pull request that opens against `main` moves the issue to In Review
- Linear GitHub rules move the issue to Done only when that pull request merges to `main` and no linked pull request stays open
- Plan start, branch creation, and CI failure do not move the issue to Done. Agents do not mark Done
- When CI fails on a linked pull request, the ticket receives no comment and the status stays unchanged
- The merge to `main` is still required before the work is treated as done. See [`docs/features/linear-status-automation.md`](../docs/features/linear-status-automation.md)
- Leave GitHub for Atlassian untouched. Do not retire Jira in this contract

## Current repository state

`main` is the live integration line and the GitHub default branch.

- Ticket branches open as `feat/KH-<linear-key>-slug` from `main`
- Pull requests target `main`
- CI runs on pushes to `main` and on pull requests
- [`.github/rulesets/development-shield.json`](../.github/rulesets/development-shield.json) requires a pull request, dismisses stale approvals, and requires `Run Tests & Coverage`, `SonarCloud Code Analysis`, `Typecheck`, and `No failing reviews`
- That ruleset has no bypass actors. Code owner review is required only where `CODEOWNERS` names a path
- [`scripts/apply-development-shield.mjs`](../scripts/apply-development-shield.mjs) writes that ruleset onto the default branch and allows repository auto-merge. It needs repository administration
- Only `main` remains as a long-lived remote branch
- [`.github/workflows/auto-merge.yml`](../.github/workflows/auto-merge.yml) queues auto-merge for low and medium risk pull requests
- That workflow authenticates with the repository secret `AUTO_MERGE_TOKEN`. It fails when the secret is missing and does not fall back to `GITHUB_TOKEN`. GitHub skips `pull_request` `closed` and `push` workflow runs for `GITHUB_TOKEN` merges, which would skip release notes, CI on `main`, and Sonar on `main`

## Why this model

One developer does not need permanent `development` / `production` branches plus tags to move the same commit through named environments. `main` is the integration line. Public deploy stays parked until the local app is stable and secure.
