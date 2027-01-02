# Architecture overview

## System context

KH Hub is an internal congregation manager: one same-origin TanStack Start app on Cloudflare. One tenant is one congregation. The generic tenant and user admin is the platform underneath.

```
                 +----------------------+
                 |  Browser             |
                 |  localhost:3000      |
                 +----------+-----------+
                            | HTML/SSR + same-origin cookies
                            v
                 +----------------------+
                 |  Start Worker        |
                 |  file routes         |
                 +--+--------+-------+--+
                    |        |       |
                    v        v       v
                   D1       KV      R2
                    |
                    +---- Better Auth tables
                    +---- tenants / connections / memberships

External: Cloudflare Email Sending for transactional email.
Contracts: src/shared
```

The Start app is the only first-party client. There is no mobile app and no public third-party API program.

It serves the current product URLs as file routes on port 3000 and Better Auth at `/api/auth` on that same origin. Users, tenants, connections, and cache purge use admin server functions. Invitation create requires a signed-in admin or coordinator and consults coordinator membership. Invitation context and current-tenant resolution require a signed-in, non-banned session. Invitation preview and accept use a valid invitation token. Storage upload, list, info, download, delete, and avatars use authenticated Start server routes under `/api/storage`. Those routes reject missing sessions and banned users. Tenant files require membership of that congregation, or a global admin. Avatar writes require the owner or an admin. The home page uses a public Start server function. There is no `/health` route.

## Repository layout

```
src/
  router.tsx                    generated file-route tree, Query wrap
  routes/                       thin file-route adapters, including `/api/auth/$` and `/api/storage`
  features/                     public, auth, app, users, invitations, tenants, publishers, settings UI
  functions/                    server functions for users, tenants, connections, cache purge, invitations, and publishers
  shared/                       Zod schemas, UI kit, i18n, auth clients
  server/                       Drizzle, use cases, email, KV, R2, Better Auth config
migrations/                     handwritten D1 SQL
vite.config.ts
wrangler.jsonc
```

Feature folders are mostly **presentation** (routes, pages, layouts). Data hooks live in `src/shared/infrastructure/lib/queries/`. Server work lives in `src/functions/`, `src/routes/api/`, and `src/server/`.

## Design style

The server domain is a partial clean architecture:

- Application: use-case classes
- Domain: repository interfaces (users, tenants)
- Infrastructure: Drizzle, KV, R2, email adapters

Auth, storage, and cache skip some of those layers. The UI is feature-sliced at the route level and otherwise a conventional React SSR app.

## Cross-cutting decisions

| Decision | Current choice |
| --- | --- |
| Origin | Same-origin Start Worker on port 3000 |
| Browser auth | Cookie session via Better Auth, not JWT |
| Validation | Zod on server-function inputs and web forms |
| Caching | KV cache-aside for user/tenant reads |
| Files | R2 keys namespaced by tenant or user. Start storage routes require a session |
| i18n | Client i18next, default Spanish |
| Multi-tenancy | One tenant is one congregation. Congregation reads and writes go through the tenant-scoped data layer on central D1 `khhub-start-db`, bound by `tenant_id`. Each congregation module adds its own tables. A later hybrid keeps that D1 as the control plane and gives each congregation its own database. Migration stays bounded if `tenant_id`, the access layer, and tenant-bound R2 keys are kept from the start. Current code keeps tenants, memberships, and connection metadata in central D1. Tenant databases are not opened |

## Related docs

- [backend.md](./backend.md)
- [frontend.md](./frontend.md)
- [data-model.md](./data-model.md)
- [auth.md](./auth.md)
- [multi-tenancy.md](./multi-tenancy.md)
- [api.md](./api.md)
- [security.md](./security.md)
