# KH Hub roadmap

Tickets live only in [Jira project KH](https://wijandev.atlassian.net/projects/KH). The only ticket id is the Jira key. This folder is not a ticket store.

An agent loads a ticket from Jira by key. If Jira cannot be read, the agent stops. It does not create a local ticket file.

What remains here:

| Path | What it is |
| --- | --- |
| [unify-tanstack-start.md](./unify-tanstack-start.md) | Start unification process and phase history |

Feature plans stay on the Jira work item and in the orchestrator handoff. Independent reviews stay on the pull request. Ticket evidence is attached to the Jira ticket, or to the pull request when that is the review record. Do not commit those artifacts to git.

Older leftover plan and review files may still sit in this folder until existing ticket evidence is attached to Jira. They are tracking leftovers, not the live store.

Public hosting and deploy work stay parked until the local app is stable and secure. The running app is one TanStack Start app at the repo root. [UC-PLAT-001](../docs/use-cases/platform/UC-PLAT-001-unify-tanstack-start.md) is implemented.
