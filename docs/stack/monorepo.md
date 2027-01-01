# Local package

## Tools

| Tool | Version / note | Role |
| --- | --- | --- |
| npm | `packageManager`: `npm@11.6.2` | Installs the root package from one lockfile |
| TypeScript | `^7.1.2` | Compiler; base config in `tsconfig.base.json`. TypeScript 7 removed `baseUrl`; path aliases stay in `tsconfig.json` |
| Node | `engines.node`: `>=26.0.0`; `.nvmrc` is `26`; CI uses Node 26 | Runtime for tooling. Node 26 is Active LTS |
| Zod | override `4.6.7`; nested `3.25.76` for Miniflare | Root and Start/Router packages use Zod 4.6.7. Miniflare stays on the nested Zod 3 pin already used with Wrangler |
| Vite+ | `1.12.0` | Unified toolchain: Vite, Vitest, Oxlint, Oxfmt, and `vp` |
| Vitest | bundled `5.1.2` | Root test runner through `vite-plus/test` |
| Drizzle Kit | `^0.31.11` | Local generate and studio |
| `@libsql/client` | `^0.18.0` | Development driver for `db:studio` after `npm i` |

Root manifest: [`package.json`](../../package.json). TypeScript base: [`tsconfig.base.json`](../../tsconfig.base.json).

## Layout

```
khhub
├── src/              Start app, shared UI/schemas, and server domain
│   ├── routes/       thin file-route adapters
│   ├── features/     product UI
│   ├── shared/       Zod schemas, UI kit, i18n, clients
│   └── server/       Drizzle, use cases, email, KV, R2, Better Auth config
├── tests/            shared, server, route, browser, and ticket tests
├── migrations/       handwritten D1 SQL
├── vite.config.ts
├── vitest.config.ts      Node and Vitest browser-mode runner; kept separate from Worker plugins
├── cloudflare.config.ts  Cloudflare Vite plugin 2 Worker config
└── wrangler.jsonc        Wrangler D1 migrations and local Worker bindings
```

Root `package.json` lists React, Vite+ (`vite-plus` and the Vite core alias), TanStack Query, TanStack Router, TanStack Start, the Cloudflare Vite plugin, the React Vite plugin, Wrangler, the `cf` CLI, Vitest coverage/UI packages, `@vitest/browser-playwright`, Playwright, Drizzle Kit, `@libsql/client`, the server-domain packages, and the UI packages the pages need (`tailwindcss`, i18n, Zustand, TanStack Form, Radix).

## Scripts

| Script | What it runs |
| --- | --- |
| `npm run dev` | Root Start app on port 3000 |
| `npm run dev:start` | Alias of `npm run dev` |
| `npm run build` | Root `vp build` |
| `npm run typecheck` | Root `tsc --noEmit` |
| `npm test` | Root `vp test` against `tests/`, including Vitest browser mode |
| `npm run test:coverage` | Root `vp test` coverage, including Vitest browser mode |
| `npm run lint` | Root `vp lint` (Oxlint) |
| `npm run fmt` | Root `vp fmt` (Oxfmt) |
| `npm run check` | Root `vp check` |
| `npm run db:migrate` | Local D1 migrations for `khhub-start-db` from root `migrations/` (`wrangler d1 migrations apply khhub-start-db --local`) |
| `npm run db:generate` | Drizzle Kit generate into `migrations/` |
| `npm run db:studio` | Drizzle Kit studio against local sqlite. Needs `@libsql/client` after `npm i` |
| `npm run bootstrap:admin` | Creates the first local admin from `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` |
| `npm run clean` | `rm -rf node_modules` |

## TypeScript layout

- Root [`tsconfig.json`](../../tsconfig.json) covers the Start app, `src/features`, `src/shared`, `src/server`, and `cloudflare.config.ts`, and includes `@cloudflare/workers-types`.
- Path aliases live in root `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, and `tests/vitest.config.ts`.

## Quality extras that are only partly wired

| File | State |
| --- | --- |
| [`vite.config.ts`](../../vite.config.ts) `fmt` | Oxfmt settings migrated from the former Prettier config |
| [`.stylelintrc.json`](../../.stylelintrc.json) | Present; Stylelint is not a dependency or script |
| [`sonar-project.properties`](../../sonar-project.properties) | SonarCloud project `WijanDev_khhub`; sources `src`, tests `tests` |
| [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) | Tests + coverage + Sonar, typecheck, and the Cloudflare Worker bundle build (`vp build` through `npm run build`, then `cf deploy --dry-run`) on `main` and PRs |
| [`.github/dependabot.yml`](../../.github/dependabot.yml) | Weekly grouped Dependabot version updates for npm and GitHub Actions |
| [`.github/workflows/jira-key.yml`](../../.github/workflows/jira-key.yml) | Fails a pull request when the title or a commit message has no unpadded Linear key, unless the author is `dependabot[bot]` |
| [`.github/workflows/release-notes.yml`](../../.github/workflows/release-notes.yml) | Generates GitHub Release notes from a pull request that merges to `main` |
| [`.github/workflows/auto-merge.yml`](../../.github/workflows/auto-merge.yml) | Queues auto-merge for low and medium risk pull requests with `AUTO_MERGE_TOKEN` |
| [`.github/release.yml`](../../.github/release.yml) | Configures GitHub generated release notes from merged pull requests |
| [`README.md`](../../README.md) | Points at `docs/docs.md`, `AGENTS.md`, and the roadmap |
| [`AGENTS.md`](../../AGENTS.md) | Always-on agent contract |
| [`.github/pull_request_template.md`](../../.github/pull_request_template.md) | Pull request body template. Asks for the Linear issue and how to test |
| [`.agents/`](../../.agents/README.md) | Workflow, practices, skills, and templates |

CI still does not run lint. Stylelint stays unwired.
