# Git flow

Status: **adopted**.

KH Hub uses a trunk-based flow. Cloudflare Previews are staging. Merge to `main` deploys production.

## Branches and environments

| Ref | Role |
| --- | --- |
| `main` | Only long-lived branch |
| `feat/KH-XXX-slug` | One ticket, one branch, opened from `main` |
| Cloudflare Preview | Staging. `wrangler preview` on the PR branch |
| Cloudflare production | `wrangler deploy` after merge to `main` |

```
feat/KH-021-scaffold-start
        |
        v
   pull request  →  Cloudflare Preview URL  →  visual evidence
        |
        v
      main  →  automatic production deploy
```

## Rules

- Open ticket work on `feat/KH-XXX-slug`
- The agent loop commits, pushes, and opens a PR against `main`
- The implementing agent never merges its own pull request
- Today a human merges
- Later, [KH-110](../roadmap/backlog/KH-110-enable-github-automerge.md) turns on GitHub auto-merge after required checks, Preview, and evidence pass
- Auth, migrations, CI workflows, Wrangler/secrets, and branch rules still need a human merge
- After merge, production deploy is automatic
- Preview URLs are for review and evidence; they are not production
- Protect Preview URLs with Cloudflare Access once real data exists

## Current repository state

Until the transition lands, the live remotes are still:

- `origin/development` — current integration line; CI runs here and on pull requests
- `origin/production` — lags behind
- local branch `apply-clean-architecture`

## Transition

1. Create `main` from the current integration line once the dirty tree is committed
2. Point CI at `main` and pull requests
3. Stop using `production` and `development` as long-lived code branches
4. Open ticket branches as `feat/KH-XXX-slug`
5. Add Cloudflare Preview on PRs and automatic production deploy on `main` when Wrangler IDs are real ([KH-014](../roadmap/backlog/KH-014-cloudflare-deploy.md))

## Why this model

One developer does not need permanent `development` / `production` branches plus tags to move the same commit through named environments. A PR Preview is the staging environment. Production stays a single automatic deploy after merge.
