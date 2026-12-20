# KH-111 — Establish trunk-based git flow on `main`

- **Status:** done
- **Priority:** P1
- **Area:** tooling, infra
- **Depends on:** KH-023 merge of the current integration line
- **Use cases:** none (chore: repository process)

## Problem

The adopted git flow is trunk-based: one long-lived `main`, ticket branches `feat/KH-XXX-slug`, PRs to `main`. The live repository still uses `development` as the default branch, `production` lags behind, `main` does not exist, and CI pushes run only on `development`.

## Outcome

- `main` exists from the current `origin/development` tip
- GitHub default branch is `main`
- CI runs on pushes to `main` and on pull requests
- The default-branch ruleset requires a pull request and the current CI/Sonar checks
- Agent docs, README, and stack docs describe the live flow, not the old `development`/`production` pair
- Public hosting and deploy stay parked in [KH-014](../backlog/KH-014-park-public-hosting.md) until the local app is stable and secure
- GitHub auto-merge stays in [KH-110](../backlog/KH-110-enable-github-automerge.md)

## Test plan

- Docs/CI chore; run `npm test` if any executable config besides the workflow changes
- Confirm CI on the ticket PR against `main`

## Evidence

- None. Docs-only / repo-process chore. Evidence skipped.

## Notes

- Pure chore: no product use case.
- `npm test` skipped because application code is unchanged.
- Evidence skipped: docs and repository-process chore.
- Only `main` remains as a long-lived remote branch.
- `origin/main` was created from `c49dc66`. GitHub default branch is `main`. The default-branch ruleset requires a pull request, `Run Tests & Coverage`, and `SonarCloud Code Analysis`, with 0 required approvals. Delete-branch-on-merge is enabled.

## Plan

- `roadmap/plans/KH-111.md`

## Docs to update

- `.agents/git-flow.md`
- `.agents/workflow.md`
- `.agents/skills/open-pull-request/SKILL.md`
- `AGENTS.md`
- `docs/stack/testing.md`
- `docs/stack/monorepo.md`
- `docs/stack/infra.md`
- `roadmap/roadmap.md`

## References

- [`.agents/git-flow.md`](../../.agents/git-flow.md)
- [KH-014](../backlog/KH-014-park-public-hosting.md)
- [KH-110](../backlog/KH-110-enable-github-automerge.md)
