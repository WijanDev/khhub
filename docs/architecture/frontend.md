# Frontend architecture

## Rendering model

The web app is TanStack Start with SSR and client hydration.

1. A request hits the Start handler ([`ssr.tsx`](../../apps/web/src/ssr.tsx))
2. [`getRouter()`](../../apps/web/src/router.tsx) builds a **code-based** route tree
3. Route loaders may prefetch API data
4. HTML streams to the browser
5. [`client.tsx`](../../apps/web/src/client.tsx) hydrates the same tree

File-based routing is explicitly disabled in [`vite.config.ts`](../../apps/web/vite.config.ts). The root Start app uses file-based routing under [`src/routes`](../../src/routes). Route files stay thin adapters; copied UI lives in [`src/features`](../../src/features).

## Route tree

`apps/web` still assembles this tree in `router.tsx`:

```
root
├── _public
│   ├── /                 home
│   └── /about
├── /auth
│   ├── /auth/signin
│   ├── /auth/signup
│   ├── /auth/forgot-password
│   ├── /auth/reset-password
│   └── /auth/verify-email
└── /app                  session required
    ├── /app/dashboard
    ├── /app/users/
    ├── /app/tenants/
    └── /app/settings/
```

On `apps/web`, `appIndexRoute` (redirect `/app` → `/app/dashboard`) is defined in [`app/presentation/routing.tsx`](../../apps/web/src/features/app/presentation/routing.tsx) and tested, but **not added** to the live tree. On the root Start app, [`src/routes/app.index.tsx`](../../src/routes/app.index.tsx) mounts that redirect. Root list URLs are `/app/users`, `/app/tenants`, and `/app/settings` with no trailing slash. `apps/web` still matches the trailing-slash index routes.

`apps/web` root layout: [`shared/presentation/routing/root.tsx`](../../apps/web/src/shared/presentation/routing/root.tsx). Root Start chrome lives in [`src/shared/presentation/routing/root.tsx`](../../src/shared/presentation/routing/root.tsx) and is rendered by [`src/routes/__root.tsx`](../../src/routes/__root.tsx). Both render the document, i18n `lang`, and the app header only when the path starts with `/app`.

## Layouts and guards

| Area | Layout | Guard |
| --- | --- | --- |
| Public | [`PublicLayout`](../../apps/web/src/features/public/presentation/ui/public-layout.tsx) and root copy | None |
| Auth | [`AuthLayout`](../../apps/web/src/features/auth/presentation/layout.tsx) | Signed-in users go to dashboard. `apps/web` loader does **not** forward SSR cookies |
| Auth | root [`src/features/auth/presentation/layout.tsx`](../../src/features/auth/presentation/layout.tsx) | Signed-in users go to dashboard. The root loader forwards SSR cookies |
| App | [`AppLayout`](../../apps/web/src/features/app/presentation/layout.tsx) and root [`src/features/app/presentation/layout.tsx`](../../src/features/app/presentation/layout.tsx) | Missing session → `/auth/signin`. SSR forwards request headers |

There are no role guards and no tenant-context guards. Any signed-in user sees Users, Tenants, and Settings.

Public pages sit under the root padded `<main>` **and** `PublicLayout`’s own header/main/footer. Auth pages are not children of `_public`, so they have no public chrome.

## Data fetching

TanStack Query is provided in the router `Wrap` and integrated with SSR Query.

| Client | File | Used for |
| --- | --- | --- |
| Better Auth (`apps/web`) | [`auth-client.ts`](../../apps/web/src/shared/infrastructure/lib/auth-client.ts) | Session and auth mutations against the API `/auth` path |
| Hono RPC (`apps/web`) | [`api-client.ts`](../../apps/web/src/shared/infrastructure/lib/api-client.ts) | Users, tenants; `storageApi` unused |
| Query hooks (`apps/web`) | [`queries/users.ts`](../../apps/web/src/shared/infrastructure/lib/queries/users.ts), [`queries/tenants.ts`](../../apps/web/src/shared/infrastructure/lib/queries/tenants.ts) | Lists, detail, mutations through the Hono client |
| Better Auth (root Start) | [`src/shared/infrastructure/lib/auth-client.ts`](../../src/shared/infrastructure/lib/auth-client.ts) | Same-origin session and auth mutations at `/api/auth` |
| Server functions (root Start) | [`src/functions/hello.ts`](../../src/functions/hello.ts), [`src/functions/users.ts`](../../src/functions/users.ts), [`src/functions/tenants.ts`](../../src/functions/tenants.ts), [`src/functions/cache.ts`](../../src/functions/cache.ts) | Public home status, plus admin users, tenants, connections, and cache purge |
| Storage routes (root Start) | [`src/routes/api/storage`](../../src/routes/api/storage) | Authenticated tenant files and avatars; no page calls them yet |
| Query hooks (root Start) | [`src/shared/infrastructure/lib/queries/users.ts`](../../src/shared/infrastructure/lib/queries/users.ts), [`src/shared/infrastructure/lib/queries/tenants.ts`](../../src/shared/infrastructure/lib/queries/tenants.ts) | Lists, detail, and mutations through those server functions |

Users index prefetches in the route loader. Tenants page uses suspense queries **without** a prefetch loader, despite a comment that data is prefetched.

On `apps/web`, SSR Query fetches and most loaders do not forward cookies. That currently works only because the Hono list APIs do not require a session. On the root Start app, users and tenants lists call admin server functions. Those functions load the session from the request cookie and reject anonymous, banned, and non-admin callers.

## Forms

Auth pages use TanStack Form + Zod. Shared helper: [`form-utils.ts`](../../apps/web/src/shared/infrastructure/lib/form-utils.ts). Field errors are i18n keys. Settings and admin tables do not use this form stack.

## Client state

[`app-store.ts`](../../apps/web/src/shared/application/stores/app-store.ts) (Zustand, persisted as `app-storage`) holds sidebar open state and language. i18next also persists language as `khhub-language`.

## i18n and UI kit

See [../stack/front.md](../stack/front.md). Default language is Spanish. Several admin strings remain English-only (delete confirm, settings “Language”).

## Feature completeness on the client

| Page | Real data | Stub |
| --- | --- | --- |
| Home / about | Root home calls a public Start server function; `apps/web` home still calls Hono `/hello` | Marketing copy; about project tree is stale |
| Auth | Full Better Auth flows | — |
| Dashboard | Session name | Fake stats and inert actions |
| Users | List, delete, cache purge | Invite |
| Tenants | List | Create, detail, connections |
| Settings | Session profile, language | Save, password, delete account |

## What the frontend assumes about the API

The UI behaves as if `/app` is private and `/users` / `/tenants` are admin tools. Hono still does not enforce that assumption, and `apps/web` still calls those open routes. Root Start server functions do enforce an admin session for users, tenants, connections, and cache purge. Root Start storage routes require a session and reject banned users. Tenant files require admin. Avatar writes require the owner or an admin. Membership is not consulted. Hono `/storage` stays open. See [auth.md](./auth.md) and [security.md](./security.md).
