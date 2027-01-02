# KH Hub documentation

KH Hub (Kingdom Hall Hub) is an internal congregation manager. One tenant is one congregation. The generic tenant and user admin is the platform underneath. The current codebase is one local TanStack Start app at the repo root. Shared schemas and types live under root `src/shared`. The server domain lives under root `src/server`.

This folder is the source of truth for how the product is built **today**. Tickets live only in [Linear team KH Hub](https://linear.app/kingdom-hall-hub/team/KH/overview). Agents follow [`../AGENTS.md`](../AGENTS.md) and [`.agents/workflow.md`](../.agents/workflow.md).

## Start here

| Document | What it covers |
| --- | --- |
| [docs.md](./docs.md) | High-level product, architecture, stack, and current status |
| [stack/](./stack/) | One file per stack area: tools, versions, and how they are wired |
| [architecture/](./architecture/) | Design of the Start app, server boundary, frontend, data, auth, and tenancy |
| [features/](./features/) | One markdown file per detected feature, named by feature, with source paths |
| [use-cases/](./use-cases/README.md) | Product documentation for required behavior, authorization, and acceptance-test status, named by use case |
| Pull request linked to the Linear issue | Proof that a ticket is resolved. Do not commit evidence to git |

Documentation lives in this `docs/` tree. Agents start at `docs/docs.md`, then `docs/features/` and `docs/use-cases/`. Name those files by feature or use-case name.

## Development workflow

Humans start feature work with [`plan-feature`](../.agents/skills/plan-feature/SKILL.md). That orchestrator writes the plan, defines the contract with the human, writes the contract to Linear with [`write-linear-ticket`](../.agents/skills/write-linear-ticket/SKILL.md), waits for human confirmation, then launches a separate implementer. Later agents receive the Linear key. Roles are in [`../.agents/roles.md`](../.agents/roles.md). The orchestrator must be a proposing model with effort at least `high`, minimum Grok, not Composer. The rest of the loop is:

1. Check dependencies and block or unify cyclic tickets
2. Keep `docs/use-cases/` as product documentation. If the Linear contract or acceptance criteria are unclear, ask the human before locking them
3. Review industry and project practices, and report differences
4. Implement with TDD
5. Cover new or changed use cases with tests and run them
6. Put evidence on the pull request linked to the Linear issue. Do not commit evidence, plans, or reviews to git
7. Update implicated `docs/` files
8. Do not create a local ticket file. Linear holds the ticket. Planning start and implementation start move the issue to In Progress. Linear GitHub rules move it to In Review when the linked pull request opens, and to Done only when that pull request merges to `main`. Agents do not mark Done
9. A new independent reviewer returns the result on every attempt, then records it on the pull request once that pull request exists
10. The synchronizer opens a pull request, checks CI, and waits for the merge to `main`. GitHub auto-merge completes low and medium risk pull requests. Sensitive paths wait for a human merge

A change is incomplete if tests, evidence, docs, independent review, PR, CI, or merge were skipped. No agent merges a pull request. GitHub auto-merge completes low and medium risk pull requests after the required checks are green and no review requests changes. Nobody can bypass those checks. Sensitive paths still need a human merge. Git flow is [`../.agents/git-flow.md`](../.agents/git-flow.md): `main` is the live integration line and PRs target `main`. Public hosting and deploy work stay parked until the local app is stable and secure. The app is one TanStack Start app. UC-PLAT-001 is implemented. The process record is [`../roadmap/unify-tanstack-start.md`](../roadmap/unify-tanstack-start.md). The local toolchain is Vite+ ([KH-33](https://linear.app/kingdom-hall-hub/issue/KH-33)). Vitest browser mode uses Playwright as the provider ([KH-32](https://linear.app/kingdom-hall-hub/issue/KH-32)).

## Product scope

KH Hub is an internal congregation manager. Confirmed product decisions:

- One tenant is one congregation.
- The generic tenant and user admin stays as the platform underneath.
- The global application administrator stays `admin`. The stored tenant management identifier is `coordinator`. Spanish UI shows «coordinador»; English UI shows «coordinator». A coordinator manages only their own congregation.
- A global admin can invite anyone. A coordinator invites publishers to the assigned congregation, including an elder or a responsible person invited as publisher.
- The product includes publishers, families, groups, meetings, territories, field service reports, and assignments. The first congregation slice is publishers and groups.
- Publishers are congregation records. A login may link to a publisher. Not every publisher has an account.
- The product is invite-only. Public signup is closed. A global admin can invite anyone. A coordinator invites publishers to the assigned congregation. The first admin comes from local `npm run bootstrap:admin`.
- Cloudflare stays. Public hosting stays parked. Real congregation personal data stays off until residency and the security bar are confirmed. Local and development environments use fake data only.
- Congregation records start in the central D1 `khhub-start-db`, scoped by `tenant_id`, and are accessed through a tenant-scoped data layer. A later hybrid keeps that D1 as the control plane and gives each congregation its own database. Migration stays bounded if `tenant_id`, the access layer, and tenant-bound R2 keys are kept from the start.

## Product status

The implemented domain is still the **generic multi-tenant admin platform** underneath that congregation product:

- Public landing and about pages
- Email/password authentication with verification, password reset, invite-only onboarding, and explicit Google or Apple linking after sign-in
- Authenticated app shell (dashboard, users, invitations, congregations, congregation status, publishers, settings). A signed-in person without permission sees an access-denied page in that shell
- Global admin module for congregation create, edit, archive, coordinator assignment, activation, invitations, and account ban, delete, and admin naming. A global admin who belongs to a congregation keeps that module and also enters the congregation as a member
- Server functions for users, tenants, tenant database connections, cache purge, invitations, congregation lifecycle, publishers, and current-tenant resolution
- Authenticated storage server routes for tenant files and avatars. Tenant files require congregation membership, or a global admin. The coordinator of an inactive congregation may use those files before activation. Publisher members of an inactive congregation cannot. Archived congregation files stay closed for every non-admin member, including the coordinator
- Email delivery through Cloudflare Email Sending
- English, Spanish, and Catalan UI strings

Publishers are implemented: a coordinator or global admin can list, create, edit, and mark publishers inactive, and can link or unlink a same-congregation login. Other congregation modules (families, groups, meetings, territories, field service reports, and assignments) are **not implemented**. Congregation reads and writes go through the tenant-scoped data layer on central D1. Each module adds its own tables. Seed data is leftover demo tenants (`Acme Corp`, `Stark Industries`). Local and development data must stay fake.

Treat this `docs/` tree as the current description of the TypeScript/Cloudflare app. Agents start at [`../AGENTS.md`](../AGENTS.md).

## High-level architecture

```
Browser
  localhost:3000
       |
       | same-origin cookies
       v
TanStack Start Worker
  ├── Better Auth at /api/auth → D1
  ├── Users/Tenants/cache/invitation server functions → D1 + KV
  ├── Storage server routes under /api/storage → R2
  └── Email adapter → Cloudflare Email Sending

Shared contracts: src/shared
Server domain: src/server
```

The Start app listens on `localhost:3000` with `npm run dev`. It serves the current product URLs as file routes and Better Auth as a same-origin server route at `/api/auth`. Users, tenants, connections, and cache purge run as admin server functions. Invitation create requires a signed-in admin or coordinator. Invitation context and current-tenant resolution require a signed-in, non-banned session. Invitation preview and accept use a valid invitation token. Storage upload, list, info, download, delete, and avatars run as authenticated Start server routes under `/api/storage`. Tenant files require membership of the named congregation, or a global admin. The coordinator of an inactive congregation may use those files before activation. Publisher members of an inactive congregation cannot. Archived congregation files stay closed for every non-admin member, including the coordinator. Mutating storage routes use `createCsrfMiddleware()`. The home page loads its public status through a Start server function. Public hosting stays parked.

## Stack at a glance

| Area | Choice | Doc |
| --- | --- | --- |
| Package | Root npm package | [stack/monorepo.md](./stack/monorepo.md) |
| Language | TypeScript 7, Node >= 26 | [stack/monorepo.md](./stack/monorepo.md) |
| Frontend | React 19, TanStack Start/Router/Query/Form, Tailwind 4 | [stack/front.md](./stack/front.md) |
| Backend | TanStack Start server functions and server routes on Cloudflare Workers | [stack/back.md](./stack/back.md) |
| Auth | Better Auth 1.7 (email/password, admin plugin) | [stack/auth.md](./stack/auth.md) |
| Database | Cloudflare D1 + Drizzle ORM | [stack/database.md](./stack/database.md) |
| Cache | Cloudflare KV | [stack/cache.md](./stack/cache.md) |
| Files | Cloudflare R2 | [stack/storage.md](./stack/storage.md) |
| Email | Cloudflare Email Sending | [stack/email.md](./stack/email.md) |
| Validation | Zod 4 in `src/shared` and server-function inputs | [stack/shared.md](./stack/shared.md) |
| Tests / CI | Vite+, Vitest, Oxlint, Oxfmt, GitHub Actions, SonarCloud | [stack/testing.md](./stack/testing.md) |
| Hosting | Wrangler, Workers + Pages/Start | [stack/infra.md](./stack/infra.md) |

## Architecture docs

| Document | Topic |
| --- | --- |
| [architecture/overview.md](./architecture/overview.md) | System context and repository layout |
| [architecture/backend.md](./architecture/backend.md) | Feature modules, use cases, repositories |
| [architecture/frontend.md](./architecture/frontend.md) | Routing, layouts, data fetching, i18n |
| [architecture/data-model.md](./architecture/data-model.md) | D1 tables, migrations, cache keys, R2 prefixes |
| [architecture/auth.md](./architecture/auth.md) | Sessions, cookies, guards, current gaps |
| [architecture/multi-tenancy.md](./architecture/multi-tenancy.md) | Confirmed tenancy model vs current behavior |
| [architecture/api.md](./architecture/api.md) | Server functions, server routes, and HTTP leftovers |
| [architecture/security.md](./architecture/security.md) | Current security posture and risks |

## Features

### Auth

- [Sign in](./features/auth/sign-in.md)
- [Sign up](./features/auth/sign-up.md)
- [Social linking](./features/auth/social-linking.md)
- [Invitations](./features/auth/invitations.md)
- [Admin bootstrap](./features/auth/admin-bootstrap.md)
- [Email verification](./features/auth/email-verification.md)
- [Forgot password](./features/auth/forgot-password.md)
- [Reset password](./features/auth/reset-password.md)
- [Sign out](./features/auth/sign-out.md)
- [Session](./features/auth/session.md)

### Users

- [List users](./features/users/list-users.md)
- [User detail](./features/users/user-detail.md)
- [Update user](./features/users/update-user.md)
- [Delete user](./features/users/delete-user.md)
- [Tenant membership](./features/users/tenant-membership.md)
- [Users cache purge](./features/users/purge-users-cache.md)

### Tenants

- [List tenants](./features/tenants/list-tenants.md)
- [Tenant CRUD](./features/tenants/tenant-crud.md)
- [Tenant connections](./features/tenants/tenant-connections.md)
- [Tenant database manager](./features/tenants/tenant-db-manager.md)
- [Current tenant](./features/tenants/current-tenant.md)
- [Tenant-scoped data](./features/tenants/tenant-scoped-data.md)
- [Global admin module](./features/admin/global-admin-module.md)
- [Congregation access](./features/congregations/congregation-access.md)

### Publishers

- [Publishers](./features/publishers/publishers.md)

### App shell

- [Dashboard](./features/app/dashboard.md)
- [Navigation](./features/app/navigation.md)
- [Settings](./features/app/settings.md)

### Public

- [Home](./features/public/home.md)
- [About](./features/public/about.md)

### Linear status

- [Linear status loop](./features/linear-status-automation.md)
- [Pull request template](./features/pull-request-template.md)
- [Release notes](./features/release-notes.md)

### Storage, email, cache, i18n

- [Tenant files](./features/storage/tenant-files.md)
- [Avatars](./features/storage/avatars.md)
- [Email providers](./features/email/providers.md)
- [Email templates](./features/email/templates.md)
- [Read-through cache](./features/cache/read-through.md)
- [Cache purge](./features/cache/purge.md)
- [Languages](./features/i18n/languages.md)

## Local development

From the repository root, after `npm install`:

1. Copy `.dev.vars.example` to `.dev.vars` and fill secrets. Generate `AUTH_SECRET` with `openssl rand -base64 32`. The Start Worker refuses a missing, short, or placeholder value.
2. Apply local D1 migrations: `npm run db:migrate` for `khhub-start-db` from root `migrations/`.
3. Create the first local admin: set `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` in `.dev.vars`, then `npm run bootstrap:admin`.
4. Start the app: `npm run dev` on port 3000.
5. Local D1, KV, and R2 state lives in root `.wrangler/state`. Plugin 2 defaults to `.cloudflare/state`; this repo sets `persistState` back to `.wrangler/state` so `npm run db:migrate` and the Start app share one database.

Useful scripts are listed in [stack/monorepo.md](./stack/monorepo.md). Deployment placeholders and unfinished Wrangler IDs are listed in [stack/infra.md](./stack/infra.md).

## What is real vs stub

| Surface | Status |
| --- | --- |
| Auth pages and Better Auth flows | Implemented. Public signup is closed. Google and Apple linking are explicit after sign-in |
| Users list, ban, name admin, delete, cache purge button | Implemented on the Start app through admin server functions |
| Congregations list, create, edit, archive, coordinator assignment | Implemented on the Start app through admin server functions |
| Congregation activation and waiting state | Implemented. Coordinator activates; admin can activate if needed |
| Dashboard | Implemented home screen. Greets the signed-in person, shows the resolved congregation, waiting state, and links to existing screens. Invite is shown for a global admin or coordinator |
| Tenant connections UI | Incomplete leftover platform UI |
| User invite | Implemented as invite-only onboarding |
| Role edit, membership UI | Coordinator assignment is on the congregation admin page |
| Settings save / password / delete account | Implemented. Profile name, language, password change, and self-delete use Better Auth. Self-delete is blocked for the current coordinator and the last global admin |
| Storage API | Implemented; no web UI. Start storage routes require a session. Tenant files require membership of that congregation, or a global admin. Inactive coordinator access is allowed. Archived files stay closed for non-admin members |
| Congregation domain | Publishers module implemented. Families, groups, meetings, territories, field service reports, and assignments are not started. Tenant-scoped data layer is implemented on central D1. Product includes publishers, families, groups, meetings, territories, field service reports, and assignments. First slice is publishers and groups |
| API authorization on business routes | Users, tenants, connections, cache purge, and congregation admin operations require an admin session. Congregation activation requires the assigned coordinator or an admin. Congregation access and current-tenant resolution require a signed-in, non-banned session. Invitation create requires a signed-in admin or coordinator. Invitation context requires a signed-in, non-banned session. Invitation preview and accept use a valid invitation token. Publishers server functions require a signed-in, non-banned coordinator of that congregation, or a global admin. A signed-in person without permission sees the access-denied page; anonymous visitors redirect to sign-in. Start storage routes require a session. Tenant files require membership of that congregation, or a global admin. The coordinator of an inactive congregation may use those files before activation. Publisher members of an inactive congregation cannot. Archived congregation files stay closed for every non-admin member, including the coordinator. Avatar writes require the owner or an admin |

## Tickets

Tickets live only in [Linear team KH Hub](https://linear.app/kingdom-hall-hub/team/KH/overview). The repo does not keep a local ticket file. [`../roadmap/unify-tanstack-start.md`](../roadmap/unify-tanstack-start.md) keeps the Start unification process record. Feature plans, independent reviews, and ticket evidence stay out of git.

Use-case status is tracked in [`use-cases/README.md`](./use-cases/README.md). The repo is one local Start app. Shared schemas live under root `src/shared`. The server domain lives under root `src/server`. Better Auth runs as a same-origin server route. Users, tenants, connections, and cache purge use admin server functions. Invitation server functions enforce invite-only onboarding. Storage uses authenticated server routes.
