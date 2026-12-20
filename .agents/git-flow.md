# Git flow

Status: **adopted**.

KH Hub uses a trunk-based flow. `main` is the live integration line. Public hosting and deploy work stay parked until the local app is stable and secure.

## Branches

| Ref | Role |
| --- | --- |
| `main` | Only long-lived branch. GitHub default branch and live integration line |
| `feat/KH-XXX-slug` | One ticket, one branch, opened from `main` |

```
feat/KH-021-scaffold-start
        |
        v
   pull request  →  CI  →  human merge
        |
        v
      main
```

## Rules

- Open ticket work on `feat/KH-XXX-slug` from `main`
- The synchronizer commits if needed, pushes, and opens a PR against `main`
- No agent merges its own pull request
- Today a human merges
- Later, [KH-110](../roadmap/backlog/KH-110-enable-github-automerge.md) turns on GitHub auto-merge after required checks and evidence pass
- Auth, migrations, CI workflows, Wrangler/secrets, and branch rules still need a human merge
- A ticket moves to `done/` only after the merge to `main`

## Current repository state

`main` is the live integration line and the GitHub default branch.

- Ticket branches open as `feat/KH-XXX-slug` from `main`
- Pull requests target `main`
- CI runs on pushes to `main` and on pull requests
- The default-branch ruleset requires a pull request and the current CI and Sonar checks
- Only `main` remains as a long-lived remote branch

GitHub auto-merge waits for [KH-110](../roadmap/backlog/KH-110-enable-github-automerge.md).

## Why this model

One developer does not need permanent `development` / `production` branches plus tags to move the same commit through named environments. `main` is the integration line. Public deploy stays parked until the local app is stable and secure.
