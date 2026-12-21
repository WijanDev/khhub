# Architecture overview

## System context

KH Hub is one same-origin TanStack Start app on Cloudflare.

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

External: Resend, Mailgun, or Unosend for transactional email.
Contracts: src/shared
```

The Start app is the only first-party client. There is no mobile app and no public third-party API program.

It serves the current product URLs as file routes on port 3000 and Better Auth at `/api/auth` on that same origin. Users, tenants, connections, and cache purge use admin server functions. Storage upload, list, info, download, delete, and avatars use authenticated Start server routes under `/api/storage`. Those routes reject missing sessions and banned users. Tenant files require admin. Avatar writes require the owner or an admin. Membership is not consulted. The home page uses a public Start server function. Remaining architecture pages that still describe the deleted two-origin tree stay on the KH-030 docs rewrite.

## Repository layout

```
src/
  router.tsx                    generated file-route tree, Query wrap
  routes/                       thin file-route adapters, including `/api/auth/$` and `/api/storage`
  features/                     public, auth, app, users, tenants, settings UI
  functions/                    admin server functions for users, tenants, connections, and cache purge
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
| Multi-tenancy | Central D1 + membership table; tenant DBs are metadata only |

## Related docs

- [backend.md](./backend.md)
- [frontend.md](./frontend.md)
- [data-model.md](./data-model.md)
- [auth.md](./auth.md)
- [multi-tenancy.md](./multi-tenancy.md)
- [api.md](./api.md)
- [security.md](./security.md)
