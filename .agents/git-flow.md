# Git flow

Status: **adopted**.

KH Hub uses a trunk-based flow. `main` is the live integration line. Cloudflare Preview and production deploy wait for [KH-014](../roadmap/backlog/KH-014-cloudflare-deploy.md).

## Branches and environments

| Ref | Role |
| --- | --- |
| `main` | Only long-lived branch. GitHub default branch and live integration line |
| `feat/KH-XXX-slug` | One ticket, one branch, opened from `main` |
| Cloudflare Preview | Staging after KH-014. `wrangler preview` on the PR branch |
| Cloudflare production | `wrangler deploy` after merge to `main`, once KH-014 lands |

```
feat/KH-021-scaffold-start
        |
        v
   pull request  →  Cloudflare Preview URL  →  visual evidence
        |
        v
      main  →  production deploy after KH-014
```

## Rules

- Open ticket work on `feat/KH-XXX-slug` from `main`
- The agent loop commits, pushes, and opens a PR against `main`
- The implementing agent never merges its own pull request
- Today a human merges
- Later, [KH-110](../roadmap/backlog/KH-110-enable-github-automerge.md) turns on GitHub auto-merge after required checks, Preview, and evidence pass
- Auth, migrations, CI workflows, Wrangler/secrets, and branch rules still need a human merge
- After merge, production deploy is automatic once [KH-014](../roadmap/backlog/KH-014-cloudflare-deploy.md) lands
- Preview URLs are for review and evidence; they are not production
- Protect Preview URLs with Cloudflare Access once real data exists

## Current repository state

`main` is the live integration line and the GitHub default branch.

- Ticket branches open as `feat/KH-XXX-slug` from `main`
- Pull requests target `main`
- CI runs on pushes to `main` and on pull requests
- The default-branch ruleset requires a pull request and the current CI and Sonar checks
- `origin/development` and `origin/production` remain as unused legacy refs

Cloudflare Preview on pull requests and automatic production deploy on merge wait for [KH-014](../roadmap/backlog/KH-014-cloudflare-deploy.md). GitHub auto-merge waits for [KH-110](../roadmap/backlog/KH-110-enable-github-automerge.md).

## Why this model

One developer does not need permanent `development` / `production` branches plus tags to move the same commit through named environments. A PR Preview is the staging environment. Production stays a single automatic deploy after merge.
