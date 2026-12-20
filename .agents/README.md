# Agent operating system

This folder is the vendor-neutral home for KH Hub agent workflow. Cursor, Codex, and other Agent Skills clients can read [skills/](skills/).

| Path | Purpose |
| --- | --- |
| [workflow.md](workflow.md) | Autonomous E2E development loop |
| [practices.md](practices.md) | Industry and project practices the agent must review |
| [use-cases.md](use-cases.md) | How use cases are written and kept in sync |
| [git-flow.md](git-flow.md) | Trunk-based branches, Cloudflare Preview, and production deploy |
| [skills/](skills/) | `plan-feature` writes `roadmap/plans/KH-XXX.md` and launches a separate implementer |
| [templates/](templates/) | Use case, ticket, test-plan, evidence, and feature-plan templates |

Always-on contract: [`../AGENTS.md`](../AGENTS.md).

Product docs stay in [`../docs/`](../docs/docs.md). Tickets stay in [`../roadmap/`](../roadmap/roadmap.md). This folder tells the agent **how** to work; it does not replace those sources of truth.
