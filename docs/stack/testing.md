# Testing and quality stack

## Tools

| Tool | Where |
| --- | --- |
| Vitest 4 | Root [`vitest.config.ts`](../../vitest.config.ts) |
| `@vitest/coverage-v8` | Coverage |
| `@vitest/ui` | Optional UI |
| Testing Library + jsdom | Route and page tests, through file-level `@vitest-environment jsdom` comments |
| Vite+ | Target toolchain after Start unification ([KH-109](../../roadmap/backlog/KH-109-migrate-vite-plus.md)) |
| Vitest browser mode | Target browser runner after KH-109; Playwright is the provider |
| Ticket evidence | [`evidence/`](../../evidence/README.md) |
| GitHub Actions | [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) |
| SonarCloud | [`sonar-project.properties`](../../sonar-project.properties) |

Root Vitest runs `tests/`. Shared and server unit tests live in `tests/`.

## How tests are organized

| Layer | Environment | Location |
| --- | --- | --- |
| Shared | Node | `tests/shared/**` |
| Server domain | Node | `tests/server/**` |
| Root scaffold | Node | `tests/scaffold/**` |
| Root file routes | Node inventory + jsdom pages | `tests/routes/**` |
| Auth, functions, storage | Node | `tests/auth/**`, `tests/functions/**`, `tests/storage/**` |
| Browser E2E | Vitest browser mode after KH-109 | Same Vitest suite; Playwright provider |
| Ticket evidence | Tests, HTTP transcripts, screenshots, CLI output | `evidence/<ticket-id>/` |

Test definitions and evidence stay separate: specs live in the test tree; proving artifacts live in `evidence/`. Prefer more proof, and prefer E2E proof.

Server setup mocks D1/KV: [`tests/server/test-utils/setup.ts`](../../tests/server/test-utils/setup.ts).  
Route setup: [`tests/routes/test-utils/setup.ts`](../../tests/routes/test-utils/setup.ts).

Run from the repo root:

```bash
npm test
npm run test:coverage
```

## CI

On push to `main` and on pull requests:

1. `npm ci --ignore-scripts`
2. `npm run test:coverage`
3. SonarQube Cloud secretless analysis (`sonarqube-auth-action` exchanges a GitHub OIDC token; no stored `SONARCLOUD_TOKEN`)

CI does **not** run lint, typecheck, or production builds. Node version in CI is 24; `.nvmrc` is 20.

## Coverage of the product

Ported server tests cover email adapters, KV, R2, schema, and tenant persistence **in isolation**. Use cases and live Drizzle repositories have no dedicated tests. Root Start storage-route tests assert session, ban, admin, and avatar-ownership checks. Root route tests cover public/auth pages, app shell guards, and several UI primitives.

## Lint / format

ESLint is not installed and no `eslint.config.*` exists. Prettier and Stylelint configs exist without packages or scripts. Lint repair stays on later tooling work.
