# Testing and quality stack

## Tools

| Tool | Where |
| --- | --- |
| Vitest 4 | Root projects + per-workspace configs |
| `@vitest/coverage-v8` | Coverage |
| `@vitest/ui` | Optional UI |
| Testing Library + jsdom | Web component/route tests |
| Vite+ | Target toolchain after Start unification ([KH-109](../../roadmap/backlog/KH-109-migrate-vite-plus.md)) |
| Vitest browser mode | Target browser runner after KH-109; Playwright is the provider |
| Ticket evidence | [`evidence/`](../../evidence/README.md) |
| GitHub Actions | [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) |
| SonarCloud | [`sonar-project.properties`](../../sonar-project.properties) |

Root Vitest: [`vitest.config.ts`](../../vitest.config.ts) loads `apps/*/vitest.config.ts`, `packages/*/vitest.config.ts`, and `tests/vitest.config.ts`.

## How tests are organized

| Workspace | Environment | Location |
| --- | --- | --- |
| API | Node | `apps/api/tests/**` mirroring `src/` |
| Web | jsdom | `apps/web/tests/**` |
| Shared | Node | `tests/shared/**` plus remaining `packages/shared/src/**/__tests__` while the shim exists |
| Server domain | Node | `tests/server/**` |
| Root scaffold | Node | `tests/scaffold/**` |
| Root file routes | Node inventory + jsdom pages | `tests/routes/**` |
| Browser E2E | Vitest browser mode after KH-109 | Same Vitest suite; Playwright provider |
| Ticket evidence | Tests, HTTP transcripts, screenshots, CLI output | `evidence/<ticket-id>/` |

Test definitions and evidence stay separate: specs live in the test tree; proving artifacts live in `evidence/`. Prefer more proof, and prefer E2E proof.

API setup mocks D1/KV: [`apps/api/tests/test-utils/setup.ts`](../../apps/api/tests/test-utils/setup.ts).  
Web setup: [`apps/web/tests/test-utils/setup.ts`](../../apps/web/tests/test-utils/setup.ts).

Run from the repo root:

```bash
npm test
npm run test:api
npm run test:web
npm run test:coverage
```

## CI

On push to `main` and on pull requests:

1. `npm ci --ignore-scripts`
2. Build `@khhub/shared`
3. `npm run test:coverage`
4. SonarQube Cloud secretless analysis (`sonarqube-auth-action` exchanges a GitHub OIDC token; no stored `SONARCLOUD_TOKEN`)

CI does **not** run lint, typecheck, or production builds. Node version in CI is 24; `.nvmrc` is 20.

## Coverage of the product

API tests cover routers, email adapters, KV, R2, schema, and middleware **in isolation**. Use cases and live Drizzle repositories have no dedicated tests. Hono router tests do not assert authentication, because those routes are currently open. Root Start storage-route tests assert session, ban, admin, and avatar-ownership checks.

Web tests cover public/auth pages, app shell guards, and several UI primitives. Query/API clients, form utils, and i18n init are thinly tested. Auth page tests mock form utilities.

`apps/api/coverage/` HTML is leftover from an older directory layout (`infrastructure/http/router.ts`) and should not be treated as current.

## Lint / format

`npm run lint` calls ESLint, but ESLint is not installed and no `eslint.config.*` exists. Prettier and Stylelint configs exist without packages or scripts.
