# KH-110 — Enable GitHub auto-merge behind required gates

- **Status:** backlog
- **Priority:** P1
- **Area:** tooling, infra
- **Depends on:** KH-014, KH-108, KH-029
- **Use cases:** none (chore: merge policy)

## Problem

Today the agent opens the pull request and a human merges. That is the right default while CI, Preview, and evidence are incomplete. After those gates exist, leaving every merge on a human click becomes easy to forget and slows the factory.

The implementing agent must never merge its own pull request. Auto-merge is a GitHub repository rule, not an agent action.

## Outcome

- `main` is protected: pull request required, required status checks, stale approvals dismissed
- GitHub auto-merge is enabled for low and medium risk changes after required checks pass
- Required checks include tests, typecheck, Preview deploy, and evidence presence once those jobs exist
- Human merge remains mandatory for sensitive paths:
  - auth and session
  - D1 migrations
  - `.github/workflows/**`
  - Wrangler and secrets config
  - agent permissions and branch rules
- `CODEOWNERS` and rulesets encode those paths
- Agent docs are updated in the same change: `AGENTS.md`, `.agents/git-flow.md`, `.agents/workflow.md`, `.agents/skills/open-pull-request/SKILL.md`

## Trigger

Pick this ticket only after all of these are true:

1. `main` exists and CI runs on pull requests against it
2. [KH-014](./KH-014-cloudflare-deploy.md) posts a Preview URL
3. [KH-108](./KH-108-playwright-evidence.md) stores browser evidence
4. At least a few agent PRs have been merged by a human without surprise

Until then this ticket stays in `backlog/`. [`roadmap/roadmap.md`](../roadmap.md) lists it in the recommended order so it is not dropped.

## References

- [`.agents/git-flow.md`](../../.agents/git-flow.md)
- [GitHub auto-merge](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/automatically-merging-a-pull-request)
- [Copilot cloud agent merge limits](https://docs.github.com/en/copilot/concepts/security-governance-and-network-settings/risks-and-mitigations)
