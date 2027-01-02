# KH Hub roadmap

Tickets live only in [Linear team KH Hub](https://linear.app/kingdom-hall-hub/team/KH/overview). The only ticket id is the Linear key. This folder is not a ticket store.

An agent loads a ticket from Linear by key. If Linear cannot be read, the agent stops. It does not create a local ticket file.

What remains here:

| Path | What it is |
| --- | --- |
| [unify-tanstack-start.md](./unify-tanstack-start.md) | Start unification process and phase history |

Feature plans stay on the Linear issue and in the orchestrator handoff. Independent reviews stay on the pull request. Ticket evidence goes on the pull request linked to the Linear issue. Do not commit those artifacts to git.

Public hosting and deploy work stay parked until the local app is stable and secure. The running app is one TanStack Start app at the repo root. [UC-PLAT-001](../docs/use-cases/platform/UC-PLAT-001-unify-tanstack-start.md) is implemented.
