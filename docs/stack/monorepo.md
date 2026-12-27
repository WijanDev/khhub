# Local package

## Tools

| Tool | Version / note | Role |
| --- | --- | --- |
| npm | `packageManager`: `npm@11.6.2` | Installs the root package from one lockfile |
| TypeScript | `^7.1.2` | Compiler; base config in `tsconfig.base.json`. TypeScript 7 removed `baseUrl`; path aliases stay in `tsconfig.json` |
| Node | `engines.node`: `>=26.0.0`; `.nvmrc` is `26`; CI uses Node 26 | Runtime for tooling. Node 26 is Active LTS |
| Zod | override `4.6.7`; nested `3.25.76` for Miniflare | Root and Start/Router packages use Zod 4.6.7. Miniflare stays on the nested Zod 3 pin already used with Wrangler |
| Vitest | `^5.1.2` | Root test runner |
| Drizzle Kit | `^0.31.11` | Local generate and studio |

Root manifest: [`package.json`](../../package.json). TypeScript base: [`tsconfig.base.json`](../../tsconfig.base.json).

## Layout

```
khhub
├── src/              Start app, shared UI/schemas, and server domain
│   ├── routes/       thin file-route adapters
│   ├── features/     product UI
│   ├── shared/       Zod schemas, UI kit, i18n, clients
│   └── server/       Drizzle, use cases, email, KV, R2, Better Auth config
├── tests/            shared, server, route, and ticket tests
├── migrations/       handwritten D1 SQL
├── vite.config.ts
├── cloudflare.config.ts  Cloudflare Vite plugin 2 Worker config
└── wrangler.jsonc        Wrangler D1 migrations and local Worker bindings
```

Root `package.json` lists React, Vite, TanStack Query, TanStack Router, TanStack Start, the Cloudflare Vite plugin, the React Vite plugin, Wrangler, the `cf` CLI, Vitest, Drizzle Kit, the server-domain packages, and the UI packages the pages need (`tailwindcss`, i18n, Zustand, TanStack Form, Radix).

## Scripts

| Script | What it runs |
| --- | --- |
| `npm run dev` | Root Start app on port 3000 |
| `npm run dev:start` | Alias of `npm run dev` |
| `npm run build` | Root `vite build` |
| `npm run typecheck` | Root `tsc --noEmit` |
| `npm test` | Root Vitest config against `tests/` |
| `npm run test:coverage` | Root Vitest coverage |
| `npm run db:migrate` | Local D1 migrations for `khhub-start-db` from root `migrations/` |
| `npm run db:generate` | Drizzle Kit generate into `migrations/` |
| `npm run db:studio` | Drizzle Kit studio against local sqlite |
| `npm run clean` | `rm -rf node_modules` |

## TypeScript layout

- Root [`tsconfig.json`](../../tsconfig.json) covers the Start app, `src/features`, `src/shared`, `src/server`, and `cloudflare.config.ts`, and includes `@cloudflare/workers-types`.
- Path aliases live in root `tsconfig.json`, `vite.config.ts`, and `vitest.config.ts`.

## Quality extras that are only partly wired

| File | State |
| --- | --- |
| [`.prettierrc`](../../.prettierrc) | Present; Prettier is not a dependency or script |
| [`.stylelintrc.json`](../../.stylelintrc.json) | Present; Stylelint is not a dependency or script |
| [`sonar-project.properties`](../../sonar-project.properties) | SonarCloud project `WijanDev_khhub`; sources `src`, tests `tests` |
| [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) | Tests + coverage + Sonar, typecheck, and the Cloudflare Worker bundle build (`vite build` then `cf deploy --dry-run`) on `main` and PRs |
| [`.github/dependabot.yml`](../../.github/dependabot.yml) | Weekly grouped Dependabot version updates for npm and GitHub Actions |
| [`.github/workflows/jira-key.yml`](../../.github/workflows/jira-key.yml) | Fails a pull request when the title or a commit message has no unpadded Jira key, unless the author is `dependabot[bot]` |
| [`.github/workflows/release-notes.yml`](../../.github/workflows/release-notes.yml) | Generates GitHub Release notes from a pull request that merges to `main` |
| [`.github/workflows/auto-merge.yml`](../../.github/workflows/auto-merge.yml) | Queues auto-merge for low and medium risk pull requests with `AUTO_MERGE_TOKEN` |
| [`.github/release.yml`](../../.github/release.yml) | Configures GitHub generated release notes from merged pull requests |
| [`README.md`](../../README.md) | Points at `docs/docs.md`, `AGENTS.md`, and the roadmap |
| [`AGENTS.md`](../../AGENTS.md) | Always-on agent contract |
| [`.github/pull_request_template.md`](../../.github/pull_request_template.md) | Pull request body template. Asks for the Jira ticket and how to test |
| [`.agents/`](../../.agents/README.md) | Workflow, practices, skills, and templates |

Lint, CI typecheck, and leftover-file cleanup stay on later tooling work.
