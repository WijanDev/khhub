# Monorepo

## Tools

| Tool | Version / note | Role |
| --- | --- | --- |
| npm workspaces | `packageManager`: `npm@11.6.2` | Installs `apps/*` and `packages/*` as one lockfile |
| Turborepo | `^2.7.3` | Orchestrates `dev`, `build`, `lint`, `typecheck`, and D1 tasks |
| TypeScript | `^5.9.3` | Shared compiler; base config in `tsconfig.base.json` |
| Node | `engines.node`: `>=20`; `.nvmrc` is `20`; CI uses Node 24 | Runtime for tooling |
| Zod | override `4.3.5`; nested `3.25.76` for Miniflare and TanStack router packages | Forced to the versions already on `main` so declaring the root Start toolchain does not lift Zod and break Wrangler |

Root manifest: [`package.json`](../../package.json). Pipeline: [`turbo.json`](../../turbo.json). TypeScript base: [`tsconfig.base.json`](../../tsconfig.base.json).

## Workspaces

```
khhub
├── apps/api          @khhub/api     Hono Worker
├── apps/web          @khhub/web     TanStack Start app
├── packages/shared   @khhub/shared  re-export shim for root src/shared
├── src/              root Start app, shared UI/schemas, and server domain
│   ├── routes/       thin file-route adapters
│   ├── features/     copied product UI
│   ├── shared/       Zod schemas, UI kit, i18n, clients
│   └── server/       Drizzle, use cases, email, KV, R2, Better Auth config
├── vite.config.ts
└── wrangler.jsonc    root Start Worker
```

`@khhub/api` and `@khhub/web` depend on `@khhub/shared` with `"*"`. The web app also imports `ApiType` from `@khhub/api` so the Hono RPC client stays typed. The API package exports TypeScript source (`./src/index.ts`), not a compiled bundle.

Workspace alias `@shared` inside each app points at that app’s own `src/shared`, **not** at `@khhub/shared`.

Root `package.json` lists React, Vite, TanStack Query, TanStack Router, TanStack Start, the Cloudflare Vite plugin, the React Vite plugin, Wrangler, the server-domain packages, and the UI packages the copied pages need (`tailwindcss`, i18n, Zustand, TanStack Form, Radix). Root dependencies no longer include `hono` or `@khhub/api`. The current web app still consumes Hono through its own workspace package. The root Start app declares that toolchain on the hybrid root manifest while workspaces remain.

## Scripts

| Script | What it runs |
| --- | --- |
| `npm run dev` | `turbo run dev` — API `wrangler dev`, web `vite`, shared `tsup --watch` |
| `npm run dev:api` / `dev:web` | Same, filtered |
| `npm run dev:start` | Root Start app on port 3000 |
| `npm run build` | Shared first (`^build`), then apps |
| `npm run build:start` | Root Start Worker build |
| `npm run typecheck` | `tsc --noEmit` in each workspace that defines it |
| `npm run lint` | `eslint src/` in api and web — **ESLint is not installed and has no config** |
| `npm test` | Root Vitest projects, **not** Turbo |
| `npm run test:api` / `test:web` | Vitest project filters |
| `npm run db:migrate` | Local D1 migrations for API `khhub-db` |
| `npm run db:migrate:start` | Local D1 migrations for Start `khhub-start-db` |
| `npm run db:migrate:prod` | Remote D1 migrations |
| `npm run clean` | `turbo run clean && rm -rf node_modules` — Unix `rm`; Turbo has no `clean` task |

## TypeScript layout

- Root [`tsconfig.json`](../../tsconfig.json) covers the Start app, `src/features`, `src/shared`, and `src/server`, and includes `@cloudflare/workers-types`. Apps still extend `tsconfig.base.json` (`ES2022`, `strict`, `moduleResolution: bundler`, `noEmit`).
- `packages/shared/tsconfig.json` is standalone, does not extend the base, and typechecks the shim plus root `src/shared`.
- Path aliases are duplicated in each app’s `tsconfig.json`, Vite config, and Vitest config.

## Quality extras that are only partly wired

| File | State |
| --- | --- |
| [`.prettierrc`](../../.prettierrc) | Present; Prettier is not a dependency or script |
| [`.stylelintrc.json`](../../.stylelintrc.json) | Present; Stylelint is not a dependency or script |
| [`sonar-project.properties`](../../sonar-project.properties) | SonarCloud project `WijanDev_khhub` |
| [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) | Tests + coverage + Sonar on `main` and PRs |
| [`README.md`](../../README.md) | Points at `docs/docs.md`, `AGENTS.md`, and the roadmap |
| [`AGENTS.md`](../../AGENTS.md) | Always-on agent contract |
| [`.agents/`](../../.agents/README.md) | Workflow, practices, skills, and templates |

## How packages build

`@khhub/shared` is the only package with a real compile step (`tsup` → `dist/`). The package re-exports root `src/shared`. Apps import the built package. Turbo `build.dependsOn: ["^build"]` and CI both build shared before tests.

The API `build` script is `echo 'No build needed for Workers'`. Wrangler bundles `src/index.ts` at deploy/dev time.
