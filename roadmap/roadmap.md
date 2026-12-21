# KH Hub roadmap

Tickets live only in [Jira project KH](https://wijandev.atlassian.net/projects/KH). The only ticket id is the Jira key. This folder is not a ticket store.

An agent loads a ticket from Jira by key. If Jira cannot be read, the agent stops. It does not create a local ticket file.

What remains here:

| Path | What it is |
| --- | --- |
| [unify-tanstack-start.md](./unify-tanstack-start.md) | Start unification process and phase history |
| [plans/](./plans/README.md) | Feature plans |
| [reviews/](./reviews/README.md) | Independent review records |

Older plans and reviews may still use a retired local id in the filename. Those filenames stay. The handoff id is the Jira key. New plans use `roadmap/plans/<jira-key>.md`. New reviews use `roadmap/reviews/<jira-key>/attempt-N.md`.

Public hosting and deploy work stay parked until the local app is stable and secure. The running app is one TanStack Start app at the repo root. [UC-PLAT-001](../docs/use-cases/platform/UC-PLAT-001-unify-tanstack-start.md) is implemented.
