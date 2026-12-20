# KH-111 — Establish trunk-based git flow on `main`

- **Status:** done
- **Priority:** P1
- **Area:** tooling, infra
- **Depends on:** KH-023 merge of the current integration line
- **Use cases:** none (chore: repository process)

## Problem

The adopted git flow is trunk-based: one long-lived `main`, ticket branches `feat/KH-XXX-slug`, PRs to `main`. The repository used `development` as the default branch, `production` lagged behind, `main` did not exist, and CI pushes ran only on `development`.

## Outcome

- `main` exists from `origin/development` tip `c49dc66`
- GitHub default branch is `main`
- CI runs on pushes to `main` and on pull requests
- The default-branch ruleset requires a pull request, `Run Tests & Coverage`, and `SonarCloud Code Analysis`, with 0 required approvals
- Delete-branch-on-merge is enabled
- Agent docs, README, and stack docs describe the live flow
- Leftover remotes `development` and `production` remain as unused legacy refs
- Cloudflare Preview and production deploy stay in [KH-014](../backlog/KH-014-cloudflare-deploy.md)
- GitHub auto-merge stays in [KH-110](../backlog/KH-110-enable-github-automerge.md)

## Test plan

- Docs/CI chore; `npm test` skipped because application code is unchanged
- CI on [PR #24](https://github.com/WijanDev/khhub/pull/24) against `main`: `Run Tests & Coverage`, `SonarCloud Code Analysis`, and `GitGuardian Security Checks` passed

## Evidence

- None. Docs-only / repo-process chore. Evidence skipped.

## Notes

- Pure chore: no product use case.
- Human merge of the pull request remains. The implementing agent does not merge.

## Plan

- `roadmap/plans/KH-111.md`

## Docs updated

- `.agents/git-flow.md`
- `.agents/workflow.md`
- `.agents/skills/open-pull-request/SKILL.md`
- `AGENTS.md`
- `README.md`
- `docs/docs.md`
- `docs/stack/testing.md`
- `docs/stack/monorepo.md`
- `docs/stack/infra.md`
- `roadmap/roadmap.md`

## References

- [`.agents/git-flow.md`](../../.agents/git-flow.md)
- [KH-014](../backlog/KH-014-cloudflare-deploy.md)
- [KH-110](../backlog/KH-110-enable-github-automerge.md)
- [PR #24](https://github.com/WijanDev/khhub/pull/24)
