# Frontend stack

Current product UI: the root TanStack Start app. It serves the current product URLs as file routes and Better Auth on the same origin. Users, tenants, and cache purge call admin server functions. Invitation pages call invitation server functions. Storage upload, list, info, download, delete, and avatars use authenticated Start server routes. Those routes reject missing sessions and banned users. Tenant files require membership of that congregation, or a global admin. Avatar writes require the owner or an admin. Invitation create consults coordinator membership. Current-tenant resolution consults membership. The home page calls a public Start server function. The previous two-origin web tree is gone.

## Frameworks and libraries

| Concern         | Tool                                               | Declared version                         |
| --------------- | -------------------------------------------------- | ---------------------------------------- |
| UI runtime      | React / React DOM                                  | `^19.3.1`                                |
| App framework   | TanStack Start                                     | `1.170.3`                                |
| Routing         | TanStack Router file-based routing                 | `1.172.1`                                |
| Server state    | TanStack Query + Router SSR Query                  | `^5.108.9` / `^1.167.4`                  |
| Forms           | TanStack Form                                      | `^1.33.6`                                |
| Validation      | Zod 4 in root `src/shared`                         | `4.6.7`                                  |
| Auth client     | Better Auth React + admin plugin                   | `^1.7.32`                                |
| Data path       | Start server functions and same-origin `/api/auth` |                                          |
| Styling         | Tailwind CSS 4 via `@tailwindcss/vite`             | `^4.3.5`                                 |
| Primitives      | Radix UI (checkbox, label, separator, slot)        | see [`package.json`](../../package.json) |
| Icons           | lucide-react, flag-icons                           |                                          |
| i18n            | i18next, react-i18next, browser language detector  |                                          |
| Client UI state | Zustand (persisted)                                | `^5.1.1`                                 |
| Bundler         | Vite+ 1.12 (Vite 8 core)                           | `vite-plus@1.12.0`                       |
| Cloudflare      | `@cloudflare/vite-plugin` 2.x, `cf`, Wrangler      |                                          |

shadcn/ui is used as a **style convention**, not as a generated component tree. Actual UI files live under [`src/shared/infrastructure/ui/`](../../src/shared/infrastructure/ui/).

## How it is mounted

Root files: [`vite.config.ts`](../../vite.config.ts), [`cloudflare.config.ts`](../../cloudflare.config.ts), [`wrangler.jsonc`](../../wrangler.jsonc), [`src/router.tsx`](../../src/router.tsx), and thin adapters under [`src/routes/`](../../src/routes/). UI lives in [`src/features/`](../../src/features/) and [`src/shared/`](../../src/shared/). `routeTree.gen.ts` stays gitignored. Plugin 2 reads `cloudflare.config.ts`. `wrangler.jsonc` stays for `wrangler d1 migrations` and the existing Wrangler binding tests.

Vite plugin order:

1. `@cloudflare/vite-plugin` with `viteEnvironment: { name: "ssr" }` and `persistState: { path: ".wrangler/state" }` so local D1 stays on the Wrangler migrate path. `npm run dev` leaves remote bindings enabled, and Plugin 2 then uses development remote only on `EMAIL`. Browser tests set `KH_HUB_DISABLE_REMOTE_BINDINGS=1` so `npm test` and CI keep EMAIL simulated
2. `tanstackStart()` with file-based routing enabled
3. `@vitejs/plugin-react`
4. `@tailwindcss/vite`

Dev server port is **3000**. Scripts: `npm run dev`, `npm run build`, and `npm run preview`.

This is an SSR app, not a client-only SPA. [`src/router.tsx`](../../src/router.tsx) builds the generated file-route tree, Query wrap, and SSR Query integration. Document chrome lives in [`src/shared/presentation/routing/root.tsx`](../../src/shared/presentation/routing/root.tsx) and is rendered by [`src/routes/__root.tsx`](../../src/routes/__root.tsx).

### Path aliases

`@`, `@app`, `@auth`, `@public`, `@settings`, `@shared`, `@tenants`, `@users` map to feature folders under `src/`.

### Auth client

[`src/shared/infrastructure/lib/auth-client.ts`](../../src/shared/infrastructure/lib/auth-client.ts) creates a Better Auth client with `basePath: '/api/auth'` on the Start origin. Session cookies are first-party on port 3000.

### Data path

Query helpers in [`src/shared/infrastructure/lib/queries/users.ts`](../../src/shared/infrastructure/lib/queries/users.ts) and [`src/shared/infrastructure/lib/queries/tenants.ts`](../../src/shared/infrastructure/lib/queries/tenants.ts) call [`src/functions/users.ts`](../../src/functions/users.ts) and [`src/functions/tenants.ts`](../../src/functions/tenants.ts). Home status calls [`src/functions/hello.ts`](../../src/functions/hello.ts). No page currently calls the storage server routes.

### UI and CSS

- Global styles: [`src/shared/infrastructure/styles/global.css`](../../src/shared/infrastructure/styles/global.css)
- Light theme only. Surfaces are warm off-white paper (`#f6f1e8` background, `#fbf8f3` cards). Text is charcoal (`#2c2a28`). The single accent is muted navy (`#2c4460`)
- Tailwind CSS 4 keeps the `:root` palette and maps utility-driving tokens through `@theme inline`
- UI type is DM Sans. Code uses system monospace. JetBrains Mono is not a brand face
- Keyboard focus uses a visible navy ring. Normal text meets WCAG 2.2 AA 4.5:1 against the paper surfaces
- Favicon: [`public/kh-hub.svg`](../../public/kh-hub.svg), a plain KH Hub mark in the same palette
- Implemented primitives: button, card, input, label, badge, separator, checkbox, form helpers, language switcher, flag, email verification card
- Missing common pieces: dialog, dropdown, table, toast, select, sheet

### i18n

[`src/shared/infrastructure/i18n/index.ts`](../../src/shared/infrastructure/i18n/index.ts) initializes i18next with `es` (default), `en`, `ca`. Detection order: `localStorage` (`khhub-language`), navigator, `htmlTag`. Zustand persist (`app-storage`) also stores language, so two stores exist.

The about page describes the current TanStack Start app and the root layout. Footer copyright names TanStack Start.

## Deploy config

[`wrangler.jsonc`](../../wrangler.jsonc) is a Worker (`main: "@tanstack/react-start/server-entry"`). D1, KV, and R2 stay local. `EMAIL` has `"remote": true` for Wrangler local paths. Plugin 2 reads the matching `dev.remote` flag from `cloudflare.config.ts`. Public hosting stays parked. See [infra.md](./infra.md) and [email.md](./email.md).

## Tests

Vitest + jsdom + Testing Library. Root tests live in [`tests/`](../../tests/). Route and page tests live in [`tests/routes/`](../../tests/routes/).
