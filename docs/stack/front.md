# Frontend stack

Current product UI: [`apps/web`](../../apps/web) (`@khhub/web`).

A root TanStack Start app also exists at the repository root. It serves the current product URLs as file routes and Better Auth on the same origin. Users, tenants, and cache purge on that app call authenticated server functions. Storage upload, list, info, download, delete, and avatars use authenticated Start server routes. Those routes reject missing sessions and banned users. Tenant files require admin. Avatar writes require the owner or an admin. Membership is not consulted. Hono `/storage` stays open. The root home page calls a public Start server function. `apps/web` still uses the Hono RPC client. The root app does not replace `apps/web` yet.

## Frameworks and libraries

| Concern | Tool | Declared version |
| --- | --- | --- |
| UI runtime | React / React DOM | `^19.2.3` |
| App framework | TanStack Start | `1.168.0` |
| Routing | TanStack Router (code-based) | `^1.144.0` |
| Server state | TanStack Query + Router SSR Query | Query is a **root** dependency `^5.90.16` |
| Forms | TanStack Form | `^1.27.7` |
| Validation | Zod 4 + `@khhub/shared` re-export of `src/shared` | `^4.3.4` |
| Auth client | Better Auth React + admin plugin | `^1.4.10` |
| HTTP | Hono RPC client (`hono/client`) on `apps/web` | `^4.11.3` |
| Styling | Tailwind CSS 4 via `@tailwindcss/vite` | `^4.1.18` |
| Primitives | Radix UI (checkbox, label, separator, slot) | see [`package.json`](../../apps/web/package.json) |
| Icons | lucide-react, flag-icons | |
| i18n | i18next, react-i18next, browser language detector | |
| Client UI state | Zustand (persisted) | `^5.0.10` |
| Bundler | Vite 7 | `^7.3.0` |
| Cloudflare | `@cloudflare/vite-plugin`, Wrangler | |

shadcn/ui is used as a **style convention** (`components.json` style `new-york`), not as a generated component tree. Actual UI files live under `apps/web/src/shared/infrastructure/ui/`. `components.json` still points at stale paths (`src/styles/global.css`, `@/components/ui`).

## How it is mounted

### Vite plugins

[`apps/web/vite.config.ts`](../../apps/web/vite.config.ts):

1. `tanstackStart` with file-based routing disabled (`routeFileIgnorePattern: '.+'`)
2. `@cloudflare/vite-plugin`
3. `@vitejs/plugin-react`
4. `@tailwindcss/vite`

Dev server port is **5173**. There is no Vite proxy: the browser talks to the API origin directly (`localhost:8787` or `api.<host>`).

### SSR and hydration

This is an SSR app, not a client-only SPA.

| File | Role |
| --- | --- |
| [`src/ssr.tsx`](../../apps/web/src/ssr.tsx) | Start request handler |
| [`src/client.tsx`](../../apps/web/src/client.tsx) | `hydrateRoot` + `StartClient` |
| [`src/router.tsx`](../../apps/web/src/router.tsx) | Code-based route tree, Query wrap, SSR Query integration |
| [`src/shared/presentation/routing/root.tsx`](../../apps/web/src/shared/presentation/routing/root.tsx) | Document shell (`<html>`, head, scripts) |

### Path aliases

`@`, `@app`, `@auth`, `@public`, `@settings`, `@shared`, `@tenants`, `@users` map to feature folders under `src/`.

### API URL resolution

[`src/shared/infrastructure/lib/api-client.ts`](../../apps/web/src/shared/infrastructure/lib/api-client.ts):

1. `VITE_API_URL` / server `API_URL` if set
2. Browser localhost → `http://localhost:8787`
3. Other browser hosts → `https://api.<hostname without www>`
4. SSR development → `http://localhost:8787`
5. SSR production default → `https://api.khhub.app`

All Hono RPC calls use `credentials: 'include'`.

### Auth client

[`src/shared/infrastructure/lib/auth-client.ts`](../../apps/web/src/shared/infrastructure/lib/auth-client.ts) creates a Better Auth client with `basePath: '/auth'` and the admin plugin. Session cookies come from the API.

### UI and CSS

- Global styles: [`src/shared/infrastructure/styles/global.css`](../../apps/web/src/shared/infrastructure/styles/global.css) (Tailwind v4, OKLCH tokens, dark-as-default palette).
- The `.dark` class is never toggled.
- Implemented primitives: button, card, input, label, badge, separator, checkbox, form helpers, language switcher, flag, email verification card.
- Missing common pieces: dialog, dropdown, table, toast, select, sheet.

### i18n

[`src/shared/infrastructure/i18n/index.ts`](../../apps/web/src/shared/infrastructure/i18n/index.ts) initializes i18next with `es` (default), `en`, `ca`. Detection order: `localStorage` (`khhub-language`), navigator, `htmlTag`. Zustand persist (`app-storage`) also stores language, so two stores exist.

## Deploy config (incomplete)

[`apps/web/wrangler.json`](../../apps/web/wrangler.json) still describes Cloudflare Pages (`pages_build_output_dir: dist/client`) and a placeholder `API_URL`. `package.json` `start` expects `.output/server/index.mjs`. Those three paths are not aligned into one documented deploy flow. See [infra.md](./infra.md).

## Root Start app

Root files: [`vite.config.ts`](../../vite.config.ts), [`wrangler.jsonc`](../../wrangler.jsonc), [`src/router.tsx`](../../src/router.tsx), and thin adapters under [`src/routes/`](../../src/routes/). Copied UI lives in [`src/features/`](../../src/features/) and [`src/shared/`](../../src/shared/). `routeTree.gen.ts` stays gitignored.

Vite plugin order on the root app:

1. `@cloudflare/vite-plugin` with `viteEnvironment: { name: "ssr" }`
2. `tanstackStart()` with file-based routing enabled
3. `@vitejs/plugin-react`
4. `@tailwindcss/vite`

Dev server port is **3000**. Scripts: `npm run dev:start`, `npm run build:start`, and `npm run preview:start`. `npm run dev` still starts the current apps.

The root Wrangler config is a Worker (`main: "@tanstack/react-start/server-entry"`). D1 is bound for Better Auth. KV `CACHE` is bound. R2 `STORAGE` is bound to a separate local bucket. Root `package.json` declares TanStack Start `1.168.0` plus the UI packages the copied pages need. Root `src/` has no Hono client. Users, tenants, connections, and cache purge live in [`src/functions/`](../../src/functions/) as authenticated server functions. The public home status lives in [`src/functions/hello.ts`](../../src/functions/hello.ts). Storage lives under [`src/routes/api/storage`](../../src/routes/api/storage) as authenticated server routes, and mutating storage routes use `createCsrfMiddleware()`. `apps/web` still uses code-based routing, the Hono client, and the API origin.

## Tests

Vitest + jsdom + Testing Library. Config: [`apps/web/vitest.config.ts`](../../apps/web/vitest.config.ts). Tests live in `apps/web/tests/`, not next to source. Root scaffold acceptance tests live in [`tests/scaffold/`](../../tests/scaffold/). Root file-routing tests live in [`tests/routes/`](../../tests/routes/).
