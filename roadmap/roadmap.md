# KH Hub roadmap

Living plan for the TypeScript app documented in [`docs/docs.md`](../docs/docs.md).

The current architecture target is **one TanStack Start app** at the repo root. The process is [unify-tanstack-start.md](./unify-tanstack-start.md).

Public hosting and deploy work stay parked until the local app is stable and secure.

## How tickets work

Each ticket is a markdown file. The **folder is the status**:

| Folder | Meaning |
| --- | --- |
| [`backlog/`](./backlog/) | Identified, not scheduled |
| [`todo/`](./todo/) | Next to pick up |
| [`in-progress/`](./in-progress/) | Currently being worked |
| [`blocked/`](./blocked/) | Waiting on a decision or dependency |
| [`done/`](./done/) | Completed and merged to `main` |

Move the file when the status changes. Keep the `Status` line in the ticket in sync with the folder.

`Parent` is a tracker. `Depends on` is a blocking prerequisite and must already be in `done/`. Cyclic dependencies mean those tickets must be unified.

Every implementation ticket starts at [`plan-feature`](../.agents/skills/plan-feature/SKILL.md), which writes [`plans/KH-XXX.md`](./plans/README.md), waits for human confirmation, then launches a separate implementer. Independent reviews go in [`reviews/`](./reviews/README.md). The rest follows [`AGENTS.md`](../AGENTS.md). Git flow is [`.agents/git-flow.md`](../.agents/git-flow.md).

Ticket IDs are `KH-XXX`. Priority is `P0` (must do before real data), `P1` (needed for a usable admin), `P2` (product completeness), `P3` (later).

Local `roadmap/` tickets stay until a later ticket remaps ids and retires those files. The orchestrator writes the live ticket contract to Jira with [`write-jira-ticket`](../.agents/skills/write-jira-ticket/SKILL.md). Later agents receive the Jira key.

## Current phase

The platform can authenticate users and list users/tenants locally. It is **not** safe for congregation data, and the congregation domain has not started.

The next engineering phase is unifying the monorepo into TanStack Start: one `src/`, file-based routing, server functions, no Hono.

Recommended order:

1. Agent workflow is in place ([KH-106](./done/KH-106-agent-workflow.md)): follow [`AGENTS.md`](../AGENTS.md) and [`.agents/workflow.md`](../.agents/workflow.md)
2. Trunk-based git flow on `main` is in place ([KH-111](./done/KH-111-establish-git-flow.md))
3. Record is done: follow [unify-tanstack-start.md](./unify-tanstack-start.md)
4. Scaffold and flatten (KH-021–KH-024)
5. Same-origin auth, server functions, and storage routes, with P0 security on that boundary (KH-025–KH-027, KH-001–KH-003)
6. Remove Hono and workspaces (KH-028–KH-030)
7. PR automation: mark Jira tickets done when a PR merges to `main` (Jira KH-44). That work stays after unification. KH-44 has no local ticket file yet
8. Upgrade TanStack Start to the latest stable version ([KH-115](./backlog/KH-115-upgrade-tanstack-start.md), Jira KH-46)
9. Migrate the unified toolchain to Vite+ and Vitest browser evidence (KH-109, KH-108)
10. Enable GitHub auto-merge behind required gates ([KH-110](./backlog/KH-110-enable-github-automerge.md))
11. Admin bootstrap (KH-004) can proceed in parallel against Better Auth + D1
12. Then admin UI, tenancy, congregation modules
13. Public hosting and deploy ([KH-014](./backlog/KH-014-park-public-hosting.md)) wait until the local app is stable and secure

Do not invest in mounting auth on the Hono API. That surface is being removed.

## Todo

| ID | Title | Priority |
| --- | --- | --- |
| [KH-020](./todo/KH-020-unify-tanstack-start.md) | Unify the app on TanStack Start | P1 |
| [KH-004](./todo/KH-004-admin-bootstrap.md) | Add a real admin bootstrap and stop open privilege escalation | P0 |

## Blocked

| ID | Title | Blocked on |
| --- | --- | --- |
| [KH-005](./blocked/KH-005-product-and-stack-direction.md) | Confirm congregation product scope | Product confirmation |
| [KH-006](./blocked/KH-006-tenancy-model.md) | Choose central D1 vs per-tenant databases | KH-005 |

## Backlog

| ID | Title | Priority |
| --- | --- | --- |
| [KH-001](./backlog/KH-001-enforce-api-auth.md) | Enforce authentication and admin checks on the Start server boundary | P0 |
| [KH-002](./backlog/KH-002-protect-secrets-and-storage.md) | Protect connection strings and stored objects | P0 |
| [KH-003](./backlog/KH-003-production-auth-config.md) | Fix production auth secret and same-origin cookies | P0 |
| [KH-010](./backlog/KH-010-align-shared-user-schema.md) | Align shared user schemas with Better Auth | P1 |
| [KH-011](./backlog/KH-011-tenant-context-and-membership.md) | Resolve current tenant and enforce membership | P1 |
| [KH-012](./backlog/KH-012-complete-admin-ui.md) | Finish users, tenants, settings, and dashboard UI | P1 |
| [KH-013](./backlog/KH-013-invite-only-onboarding.md) | Replace public signup with invitations | P1 |
| [KH-014](./backlog/KH-014-park-public-hosting.md) | Park public hosting and deploy until the app is stable | P1 |
| [KH-015](./backlog/KH-015-fix-cache-purge-and-ssr-cookies.md) | Fix cache purge prefixes | P1 |
| [KH-016](./backlog/KH-016-tooling-lint-ci-docs.md) | Repair lint, CI gaps, README, and leftover files | P2 |
| [KH-017](./backlog/KH-017-congregation-domain.md) | Model congregation modules | P2 |
| [KH-018](./backlog/KH-018-i18n-and-email-hardening.md) | Finish translations and escape email HTML | P2 |
| [KH-019](./backlog/KH-019-storage-ui-and-avatars.md) | Add file/avatar UI and sync `user.image` | P2 |
| [KH-028](./backlog/KH-028-remove-hono-client.md) | Point the UI at server functions and remove Hono | P1 |
| [KH-029](./backlog/KH-029-unify-tooling-deploy.md) | Unify local tooling and delete workspaces | P1 |
| [KH-030](./backlog/KH-030-rewrite-docs-unified-app.md) | Rewrite docs for the unified Start app | P2 |
| [KH-108](./backlog/KH-108-playwright-evidence.md) | Wire Vitest browser evidence after Vite+ | P1 |
| [KH-109](./backlog/KH-109-migrate-vite-plus.md) | Migrate the unified app toolchain to Vite+ | P1 |
| [KH-110](./backlog/KH-110-enable-github-automerge.md) | Enable GitHub auto-merge behind required gates | P1 |
| [KH-115](./backlog/KH-115-upgrade-tanstack-start.md) | Upgrade TanStack Start to the latest stable version | P1 |

## In progress

| ID | Title | Priority |
| --- | --- | --- |
| [KH-027](./in-progress/KH-027-storage-server-routes.md) | Move storage to authenticated server routes | P0 |

## Done

| ID | Title |
| --- | --- |
| [KH-100](./done/KH-100-monorepo-cloudflare-platform.md) | TypeScript monorepo platform |
| [KH-101](./done/KH-101-email-password-auth.md) | Email/password auth with verification and reset |
| [KH-102](./done/KH-102-users-and-tenants-apis.md) | Users, tenants, connections, and membership APIs |
| [KH-103](./done/KH-103-storage-email-cache.md) | Object storage, email adapters, KV cache |
| [KH-104](./done/KH-104-web-shell-and-i18n.md) | Web shell, auth pages, lists, and i18n |
| [KH-105](./done/KH-105-project-documentation.md) | `docs/` analysis and this roadmap |
| [KH-106](./done/KH-106-agent-workflow.md) | Agent operating system, use cases, and E2E development loop |
| [KH-107](./done/KH-107-workflow-evidence-review-pr.md) | Extend the agent loop with evidence, independent review, PR, CI, and merge sync |
| [KH-111](./done/KH-111-establish-git-flow.md) | Establish trunk-based git flow on `main` |
| [KH-112](./done/KH-112-write-jira-tickets.md) | Add a skill that writes Jira tickets with acceptance criteria |
| [KH-021](./done/KH-021-scaffold-root-start-app.md) | Scaffold a single root TanStack Start app |
| [KH-022](./done/KH-022-flatten-shared-schemas.md) | Flatten shared schemas into `src/shared` |
| [KH-023](./done/KH-023-port-server-domain.md) | Port the server domain off Hono Context |
| [KH-024](./done/KH-024-file-based-routing.md) | Switch to file-based routing and layouts |
| [KH-025](./done/KH-025-same-origin-better-auth.md) | Mount Better Auth as a same-origin server route |
| [KH-026](./done/KH-026-server-functions-users-tenants.md) | Replace users, tenants, and cache JSON APIs with server functions |

## Out of scope until KH-005

Congregation workflows (publishers, groups, territories, reports, assignments) stay in backlog until congregation product scope is confirmed. Stack direction is already one TanStack Start app. The current code is a generic tenant admin, not those modules.
