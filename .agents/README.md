# Agent operating system

This folder is the vendor-neutral home for KH Hub agent workflow. Cursor, Codex, and other Agent Skills clients can read [skills/](skills/).

| Path | Purpose |
| --- | --- |
| [roles.md](roles.md) | Orchestrator, implementer, reviewer, synchronizer, and the orchestrator model floor |
| [workflow.md](workflow.md) | E2E development loop |
| [practices.md](practices.md) | Industry and project practices the agent must review |
| [use-cases.md](use-cases.md) | Product use-case documentation; the live ticket contract is the Linear issue |
| [git-flow.md](git-flow.md) | Trunk-based branches, PRs to `main`, auto-merge for low and medium risk, human merge for sensitive paths |
| [skills/](skills/) | `plan-feature` is the orchestrator entry point; `write-linear-ticket` writes the Linear contract |
| [templates/](templates/) | Use case, ticket, test-plan, evidence, review, and feature-plan templates |

Always-on contract: [`../AGENTS.md`](../AGENTS.md).

Product docs stay in [`../docs/docs.md`](../docs/docs.md), [`../docs/features/`](../docs/features/), and [`../docs/use-cases/`](../docs/use-cases/README.md). Name those files by feature or use-case name. The live ticket contract is the Linear issue written by [`write-linear-ticket`](skills/write-linear-ticket/SKILL.md). Linear team KH Hub is the only ticket store. [`../roadmap/unify-tanstack-start.md`](../roadmap/unify-tanstack-start.md) keeps the unification process. Plans, reviews, and ticket evidence stay out of git. If Linear cannot be read, stop. This folder tells the agent **how** to work; it does not replace those sources of truth.
