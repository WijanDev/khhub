# Agent operating system

This folder is the vendor-neutral home for KH Hub agent workflow. Cursor, Codex, and other Agent Skills clients can read [skills/](skills/).

| Path | Purpose |
| --- | --- |
| [roles.md](roles.md) | Orchestrator, implementer, reviewer, synchronizer, and the orchestrator model floor |
| [workflow.md](workflow.md) | E2E development loop |
| [practices.md](practices.md) | Industry and project practices the agent must review |
| [use-cases.md](use-cases.md) | How use cases are written and kept in sync |
| [git-flow.md](git-flow.md) | Trunk-based branches, PRs to `main`, human merge |
| [skills/](skills/) | `plan-feature` is the orchestrator entry point |
| [templates/](templates/) | Use case, ticket, test-plan, evidence, review, and feature-plan templates |

Always-on contract: [`../AGENTS.md`](../AGENTS.md).

Product docs stay in [`../docs/`](../docs/docs.md). Tickets stay in [`../roadmap/`](../roadmap/roadmap.md). This folder tells the agent **how** to work; it does not replace those sources of truth.
