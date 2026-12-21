# KH Hub documentation

KH Hub (Kingdom Hall Hub) is an internal congregation manager. The current codebase is a TypeScript monorepo: a Hono API on Cloudflare Workers, a TanStack Start web app, and a shared Zod package. A root TanStack Start app now lives beside those apps and serves the current product URLs as file routes. Shared schemas and types now live under root `src/shared`; `@khhub/shared` re-exports them until workspaces are deleted. The current apps remain the running product until cutover.

This folder is the source of truth for how the product is built **today**. Roadmap work lives in [`../roadmap/roadmap.md`](../roadmap/roadmap.md). Agents follow [`../AGENTS.md`](../AGENTS.md) and [`.agents/workflow.md`](../.agents/workflow.md).

## Start here

| Document | What it covers |
| --- | --- |
| [docs.md](./docs.md) | High-level product, architecture, stack, and current status |
| [stack/](./stack/) | One file per stack area: tools, versions, and how they are wired |
| [architecture/](./architecture/) | Design of the monorepo, API layers, frontend, data, auth, and tenancy |
| [features/](./features/) | One markdown file per detected feature, named by feature, with source paths |
| [use-cases/](./use-cases/README.md) | Product documentation for required behavior, authorization, and acceptance-test status, named by use case |
| [`../evidence/`](../evidence/README.md) | Proof that a ticket is resolved |

Documentation lives in this `docs/` tree. Agents start at `docs/docs.md`, then `docs/features/` and `docs/use-cases/`. Name those files by feature or use-case name.

## Development workflow

Humans start feature work with [`plan-feature`](../.agents/skills/plan-feature/SKILL.md). That orchestrator writes the plan, defines the contract with the human, writes the contract to Jira with [`write-jira-ticket`](../.agents/skills/write-jira-ticket/SKILL.md), waits for human confirmation, then launches a separate implementer. Later agents receive the Jira key. Roles are in [`../.agents/roles.md`](../.agents/roles.md). The orchestrator must be a proposing model with effort at least `high`, minimum Grok, not Composer. The rest of the loop is:

1. Check dependencies and block or unify cyclic tickets
2. Keep `docs/use-cases/` as product documentation. If the Jira contract or acceptance criteria are unclear, ask the human before locking them
3. Review industry and project practices, and report differences
4. Implement with TDD
5. Cover new or changed use cases with tests and run them
6. Leave evidence under `evidence/<ticket-id>/`
7. Update implicated `docs/` files
8. Keep the ticket `in-progress` and update [`../roadmap/roadmap.md`](../roadmap/roadmap.md)
9. A new independent reviewer writes `roadmap/reviews/KH-XXX/attempt-N.md` on every attempt
10. The synchronizer opens a pull request, checks CI, waits for the human merge to `main`, then moves the ticket to `done/`

A change is incomplete if tests, evidence, docs, roadmap, independent review, PR, CI, or merge were skipped. No agent merges. Today a human merges. GitHub auto-merge waits for [KH-110](../roadmap/backlog/KH-110-enable-github-automerge.md). Git flow is [`../.agents/git-flow.md`](../.agents/git-flow.md): `main` is the live integration line and PRs target `main`. Public hosting and deploy work stay parked until the local app is stable and secure. Unification of the app onto TanStack Start is planned in [`../roadmap/unify-tanstack-start.md`](../roadmap/unify-tanstack-start.md). After that cutover, [KH-109](../roadmap/backlog/KH-109-migrate-vite-plus.md) migrates the toolchain to Vite+ and Vitest browser mode.

## Product status

The repository still describes the product as a congregation manager, but the implemented domain is a **generic multi-tenant admin platform**:

- Public landing and about pages
- Email/password authentication with verification and password reset
- Authenticated app shell (dashboard, users, tenants, settings)
- REST APIs for users, tenants, tenant database connections, file storage, and cache purge
- Email delivery through Resend, Mailgun, or Unosend
- English, Spanish, and Catalan UI strings

Congregation-specific modules (publishers, groups, field service reports, territories, assignments) are **not implemented**. Seed data is leftover demo tenants (`Acme Corp`, `Stark Industries`).

Treat this `docs/` tree as the current description of the TypeScript/Cloudflare app. Agents start at [`../AGENTS.md`](../AGENTS.md).

## High-level architecture

```
Browser
  khhub.app / localhost:5173
       |
       | cookies (credentials: include)
       v
TanStack Start web app (@khhub/web)
       |
       | HTTPS to api.khhub.app / localhost:8787
       v
Hono Worker (@khhub/api)
  ├── Better Auth  → D1 (user, session, account, verification)
  ├── Users/Tenants use cases → D1 + KV cache
  ├── Storage use cases → R2
  └── Email adapters → Resend / Mailgun / Unosend

Shared contracts: src/shared (Zod schemas and TypeScript types), re-exported as @khhub/shared
Server domain: src/server (Drizzle, use cases, email, KV, R2, Better Auth config)
```

The web app and API run on **separate origins**. Session cookies are issued by the API under `/auth`. The web client always sends `credentials: 'include'`. CORS on the API allows local Vite ports and the production web origins.

A root Start app listens on `localhost:3000` with `npm run dev:start`. It serves the current product URLs as file routes and Better Auth as a same-origin server route at `/api/auth`. Users, tenants, connections, and cache purge on that app run as authenticated server functions. Storage upload, list, info, download, delete, and avatars run as authenticated Start server routes under `/api/storage`. Mutating storage routes use `createCsrfMiddleware()`. The root home page loads its public status through a Start server function and no longer uses the Hono client. `apps/web` still calls the Hono API on port 8787 and remains the code-based product UI on port 5173 until cutover. `npm run dev` still starts the current apps on ports 5173 and 8787. Remaining unification work stays on KH-029 and later.

## Stack at a glance

| Area | Choice | Doc |
| --- | --- | --- |
| Monorepo | npm workspaces + Turborepo | [stack/monorepo.md](./stack/monorepo.md) |
| Language | TypeScript 5.9, Node >= 20 | [stack/monorepo.md](./stack/monorepo.md) |
| Frontend | React 19, TanStack Start/Router/Query/Form, Tailwind 4 | [stack/front.md](./stack/front.md) |
| Backend | Hono 4 on Cloudflare Workers | [stack/back.md](./stack/back.md) |
| Auth | Better Auth 1.4 (email/password, admin plugin) | [stack/auth.md](./stack/auth.md) |
| Database | Cloudflare D1 + Drizzle ORM | [stack/database.md](./stack/database.md) |
| Cache | Cloudflare KV | [stack/cache.md](./stack/cache.md) |
| Files | Cloudflare R2 | [stack/storage.md](./stack/storage.md) |
| Email | Resend (default), Mailgun, Unosend | [stack/email.md](./stack/email.md) |
| Validation | Zod 4 in `src/shared` and API middleware | [stack/shared.md](./stack/shared.md) |
| Tests / CI | Vitest, GitHub Actions, SonarCloud | [stack/testing.md](./stack/testing.md) |
| Hosting | Wrangler, Workers + Pages/Start | [stack/infra.md](./stack/infra.md) |

## Architecture docs

| Document | Topic |
| --- | --- |
| [architecture/overview.md](./architecture/overview.md) | System context and repository layout |
| [architecture/backend.md](./architecture/backend.md) | Feature modules, use cases, repositories |
| [architecture/frontend.md](./architecture/frontend.md) | Routing, layouts, data fetching, i18n |
| [architecture/data-model.md](./architecture/data-model.md) | D1 tables, migrations, cache keys, R2 prefixes |
| [architecture/auth.md](./architecture/auth.md) | Sessions, cookies, guards, current gaps |
| [architecture/multi-tenancy.md](./architecture/multi-tenancy.md) | Intended tenant model vs current behavior |
| [architecture/api.md](./architecture/api.md) | HTTP surface, CORS, RPC typing |
| [architecture/security.md](./architecture/security.md) | Current security posture and risks |

## Features

### Auth

- [Sign in](./features/auth/sign-in.md)
- [Sign up](./features/auth/sign-up.md)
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

### App shell

- [Dashboard](./features/app/dashboard.md)
- [Navigation](./features/app/navigation.md)
- [Settings](./features/app/settings.md)

### Public

- [Home](./features/public/home.md)
- [About](./features/public/about.md)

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

1. Copy `apps/api/.dev.vars.example` to `apps/api/.dev.vars` and fill secrets.
2. Copy `.dev.vars.example` to `.dev.vars` for the root Start app. `AUTH_SECRET` is required there.
3. Apply local D1 migrations: `npm run db:migrate` for the API, and `npm run db:migrate:start` for the root Start Worker.
4. Start both apps: `npm run dev` (API on port 8787, web on 5173).
5. Optional: start the root Start app with `npm run dev:start` on port 3000.

Useful scripts are listed in [stack/monorepo.md](./stack/monorepo.md). Deployment placeholders and unfinished Wrangler IDs are listed in [stack/infra.md](./stack/infra.md).

## What is real vs stub

| Surface | Status |
| --- | --- |
| Auth pages and Better Auth flows | Implemented |
| Users list, delete, cache purge button | Implemented against the API on `apps/web`; the root Start app uses admin server functions |
| Tenants list | Implemented against the API on `apps/web`; the root Start app uses an admin server function |
| Dashboard metrics and quick actions | Placeholder UI |
| Tenant create / detail / connections UI | Buttons and hooks exist; pages are incomplete |
| User invite, role edit, membership UI | Not implemented |
| Settings save / password / delete account | Display-only |
| Storage API | Implemented; no web UI. Root Start storage routes require a session; Hono `/storage` stays unauthenticated |
| Congregation domain | Not started |
| API authorization on business routes | Hono middleware exists and stays unused; root Start server functions require an admin session; root Start storage routes require a session, with admin for tenant files and owner-or-admin for avatar writes |

## Related roadmap

Local tickets remain under `roadmap/` until a later ticket retires those files. The live ticket contract is the Jira work item. Open local work is tracked under `roadmap/`:

- `backlog/` — identified, not scheduled
- `todo/` — next to pick up
- `in-progress/` — currently being worked
- `blocked/` — waiting on a decision or dependency
- `done/` — completed tickets
- `plans/` — feature plans written by `plan-feature`

Use-case status is tracked in [`use-cases/README.md`](./use-cases/README.md). A root Start app now exists beside `apps/` and serves the current URLs as file routes. Shared schemas live under root `src/shared`. The server domain lives under root `src/server`. Better Auth now runs as a same-origin server route on that Start app. Users, tenants, connections, and cache purge now have an authenticated Start server-function path. Storage now has an authenticated Start server-route path. The root Start app no longer uses the Hono client. `apps/web` still does. Remaining unification work stays on KH-029 and later.
