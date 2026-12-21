# Architecture overview

## System context

KH Hub is a two-origin web system on Cloudflare, plus shared TypeScript contracts under root `src/shared`.

```
                 +----------------------+
                 |  Browser             |
                 |  khhub.app :5173     |
                 +----------+-----------+
                            | HTML/SSR + credentialed fetch
                            v
                 +----------------------+
                 |  @khhub/web          |
                 |  TanStack Start      |
                 +----------+-----------+
                            | JSON + cookies
                            v
                 +----------------------+
                 |  @khhub/api          |
                 |  Hono Worker         |
                 +--+--------+-------+--+
                    |        |       |
                    v        v       v
                   D1       KV      R2
                    |
                    +---- Better Auth tables
                    +---- tenants / connections / memberships

External: Resend, Mailgun, or Unosend for transactional email.
Contracts: src/shared, re-exported as @khhub/shared
```

The web app is the only first-party client. There is no mobile app and no public third-party API program.

A root TanStack Start app now sits beside this two-origin system. It serves the current product URLs as file routes on port 3000 and Better Auth at `/api/auth` on that same origin. Users, tenants, connections, and cache purge on that app use admin server functions. Storage upload, list, info, download, delete, and avatars use authenticated Start server routes under `/api/storage`. Those routes reject missing sessions and banned users. Tenant files require admin. Avatar writes require the owner or an admin. Membership is not consulted. Hono `/storage` stays open. The root home page uses a public Start server function. `apps/web` still calls the API and remains the code-based product UI until later unification tickets.

## Repository layout

```
apps/api/src/
  index.ts                      Worker entry, CORS, route mount
  shared/                       Hono Variables, HTTP middleware, domain shims
  features/
    auth/                       Hono Better Auth mount; config lives in src/server/auth
    users/                      Hono router; domain shims for src/server/users
    tenants/                    Hono router; domain shims for src/server/tenants
    storage/                    Hono router; domain shims for src/server/storage
    email/                      shims for src/server/email
    cache/                      Hono purge router; domain shims for src/server/cache

apps/web/src/
  client.tsx / ssr.tsx / router.tsx
  features/                     public, auth, app, users, tenants, settings
  shared/                       UI kit, i18n, API/auth clients, query hooks

packages/shared/src/            re-export shim for root src/shared

src/                            root Start app
  router.tsx                    generated file-route tree, Query wrap
  routes/                       thin file-route adapters, including `/api/auth/$` and `/api/storage`
  features/                     copied public, auth, app, users, tenants, settings UI
  functions/                    admin server functions for users, tenants, connections, and cache purge
  shared/                       Zod schemas, UI kit, i18n, API/auth clients
  server/                       Drizzle, use cases, email, KV, R2, Better Auth config
vite.config.ts
wrangler.jsonc
```

Feature folders on the API are the unit of backend design. Feature folders on the web are mostly **presentation** (routes, pages, layouts). Data hooks live in `apps/web/src/shared/infrastructure/lib/queries/`.

## Design style

The API is a partial clean architecture:

- Presentation: Hono routers
- Application: use-case classes
- Domain: repository interfaces (users, tenants)
- Infrastructure: Drizzle, KV, R2, email adapters

Auth, storage, and cache skip some of those layers. The web app is feature-sliced at the route level and otherwise a conventional React SSR app.

## Cross-cutting decisions

| Decision | Current choice |
| --- | --- |
| API prefix | None; subdomain `api.*` |
| Browser auth | Cookie session via Better Auth, not JWT |
| Validation | Zod on API JSON bodies and web forms |
| Caching | KV cache-aside for user/tenant reads |
| Files | R2 keys namespaced by tenant or user. Start storage routes require a session; Hono `/storage` stays open |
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
