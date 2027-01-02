# Frontend architecture

## Rendering model

The app is TanStack Start with SSR and client hydration.

1. A request hits the Start Worker on port 3000
2. [`getRouter()`](../../src/router.tsx) builds the generated **file-based** route tree
3. Route loaders may prefetch server-function data
4. HTML streams to the browser
5. The client hydrates the same tree

File-based routing lives under [`src/routes`](../../src/routes). Route files stay thin adapters; UI lives in [`src/features`](../../src/features).

## Route tree

```
root
├── _public
│   ├── /                 home
│   └── /about
├── /auth
│   ├── /auth/signin
│   ├── /auth/signup
│   ├── /auth/invite
│   ├── /auth/forgot-password
│   ├── /auth/reset-password
│   └── /auth/verify-email
└── /app                  session required
    ├── /app/dashboard
    ├── /app/users
    ├── /app/invitations
    ├── /app/tenants
    ├── /app/congregation
    ├── /app/publishers
    └── /app/settings
```

[`src/routes/app.index.tsx`](../../src/routes/app.index.tsx) redirects `/app` to `/app/dashboard`. List URLs have no trailing slash.

Root chrome lives in [`src/shared/presentation/routing/root.tsx`](../../src/shared/presentation/routing/root.tsx) and is rendered by [`src/routes/__root.tsx`](../../src/routes/__root.tsx). It renders the document, i18n `lang`, the KH Hub favicon, and the app header only when the path starts with `/app`. Public, auth, and signed-in layouts share the light paper surfaces, charcoal text, and muted navy accent from the global Tailwind tokens. Headers and cards are solid paper, without glass blur or gradient wordmarks. The public header wraps on a narrow viewport so translated labels stay fully visible. The users list stacks and wraps on a narrow viewport so translated labels stay fully visible.

## Layouts and guards

| Area   | Layout                                                                                         | Guard                                                                                   |
| ------ | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Public | [`PublicLayout`](../../src/features/public/presentation/ui/public-layout.tsx)                  | None                                                                                    |
| Auth   | [`src/features/auth/presentation/layout.tsx`](../../src/features/auth/presentation/layout.tsx) | Signed-in users go to dashboard, except `/auth/invite`. The loader forwards SSR cookies |
| App    | [`src/features/app/presentation/layout.tsx`](../../src/features/app/presentation/layout.tsx)   | Missing session → `/auth/signin`. SSR forwards request headers                          |

There are no tenant-context guards. Admin navigation hides congregations and users from non-admin users. Those UI choices are not authorization. Server functions still reject callers without the required session. The router `defaultErrorComponent` is the app route error page. When an admin server function rejects a signed-in person, that page says they do not have permission to view this page and should request permissions from an administrator. It stays inside the app shell, so the header, sidebar, and home link remain. Anonymous visitors are still redirected to sign-in by the app loader.

Public pages sit under the root padded `<main>` **and** `PublicLayout`’s own header/main/footer. Auth pages are not children of `_public`, so they have no public chrome.

## Data fetching

TanStack Query is provided in the router `Wrap` and integrated with SSR Query.

| Client           | File                                                                                                                                                                                                                                                                                                             | Used for                                                                            |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Better Auth      | [`src/shared/infrastructure/lib/auth-client.ts`](../../src/shared/infrastructure/lib/auth-client.ts)                                                                                                                                                                                                             | Same-origin session and auth mutations at `/api/auth`                               |
| Server functions | [`src/functions/hello.ts`](../../src/functions/hello.ts), [`src/functions/users.ts`](../../src/functions/users.ts), [`src/functions/tenants.ts`](../../src/functions/tenants.ts), [`src/functions/cache.ts`](../../src/functions/cache.ts), [`src/functions/invitations.ts`](../../src/functions/invitations.ts), [`src/functions/publishers.ts`](../../src/functions/publishers.ts) | Public home status, admin users, tenants, connections, cache purge, invitations, and publishers |
| Storage routes   | [`src/routes/api/storage`](../../src/routes/api/storage)                                                                                                                                                                                                                                                         | Authenticated tenant files and avatars; no page calls them yet                      |
| Query hooks      | [`src/shared/infrastructure/lib/queries/users.ts`](../../src/shared/infrastructure/lib/queries/users.ts), [`src/shared/infrastructure/lib/queries/tenants.ts`](../../src/shared/infrastructure/lib/queries/tenants.ts)                                                                                           | Lists, detail, and mutations through those server functions                         |

Users index prefetches in the route loader. Tenants page uses suspense queries **without** a prefetch loader, despite a comment that data is prefetched.

Users and tenants lists call admin server functions. Those functions load the session from the request cookie and reject anonymous, banned, and non-admin callers.

## Forms

Auth pages use TanStack Form + Zod. Shared helper: [`form-utils.ts`](../../src/shared/infrastructure/lib/form-utils.ts). Field errors are i18n keys. Settings and admin tables do not use this form stack.

## Client state

[`app-store.ts`](../../src/shared/application/stores/app-store.ts) (Zustand, persisted as `app-storage`) holds sidebar open state and language. i18next also persists language as `khhub-language`.

## i18n and UI kit

See [../stack/front.md](../stack/front.md). Default language is Spanish. Users delete confirm and failure alert use the active UI language.

## Feature completeness on the client

| Page         | Real data                                                                      | Stub                                          |
| ------------ | ------------------------------------------------------------------------------ | --------------------------------------------- |
| Home / about | Home calls a public Start server function                                      | Marketing copy                                |
| Auth         | Full Better Auth flows                                                         | —                                             |
| Dashboard    | Session name, resolved congregation, waiting state, and role-appropriate links | Congregation activity modules are not started |
| Users        | List, delete, cache purge, invite link to `/app/invitations`                   | —                                             |
| Invitations  | Invite form for admin and coordinator                                          | —                                             |
| Publishers   | List, create, edit, mark inactive, link and unlink a same-congregation login   | —                                             |
| Tenants      | List                                                                           | Create, detail, connections                   |
| Settings     | Profile name, language, password change, self-delete                           | Avatar upload                                 |

## What the frontend assumes about the server

The UI behaves as if `/app` is private and users / tenants are admin tools. Start server functions enforce an admin session for users, tenants, connections, and cache purge. Invitation create requires a signed-in admin or coordinator and consults coordinator membership. Current-tenant resolution requires a signed-in session. Start storage routes require a session and reject banned users. Tenant files require membership of that congregation, or a global admin. Avatar writes require the owner or an admin. See [auth.md](./auth.md) and [security.md](./security.md).
