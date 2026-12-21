# Testing and quality stack

## Tools

| Tool | Where |
| --- | --- |
| Vitest 4 | Root [`vitest.config.ts`](../../vitest.config.ts) |
| `@vitest/coverage-v8` | Coverage |
| `@vitest/ui` | Optional UI |
| Testing Library + jsdom | Route and page tests, through file-level `@vitest-environment jsdom` comments |
| Vite+ | Later toolchain ([KH-33](https://wijandev.atlassian.net/browse/KH-33)) |
| Vitest browser mode | Later browser runner after KH-33; Playwright is the provider |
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
| Browser E2E | Vitest browser mode after KH-33 | Same Vitest suite; Playwright provider |
| Ticket evidence | Tests, HTTP transcripts, screenshots, CLI output | `evidence/<jira-key>/` |

Test definitions and evidence stay separate: specs live in the test tree; proving artifacts live in `evidence/`. Prefer more proof, and prefer E2E proof.

Server setup mocks D1/KV: [`tests/server/test-utils/setup.ts`](../../tests/server/test-utils/setup.ts).  
Route setup: [`tests/routes/test-utils/setup.ts`](../../tests/routes/test-utils/setup.ts).

Run from the repo root:

```bash
npm test
npm run test:coverage
```

## CI

On push to `main` and on pull requests, [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) runs two jobs:

1. `npm ci --ignore-scripts`, then `npm run test:coverage` (`Run Tests & Coverage`)
2. SonarQube Cloud secretless analysis in that same job (`sonarqube-auth-action` exchanges a GitHub OIDC token; no stored `SONARCLOUD_TOKEN`). The check name is `SonarCloud Code Analysis`
3. A second job generates the route tree with `node scripts/generate-route-tree.mjs`, then runs `npm run typecheck` (`Typecheck`). `src/routeTree.gen.ts` stays gitignored. `@types/react`, `@types/react-dom`, and `@types/node` are direct dev dependencies so that job can see JSX and Node types. npm 11 does not install those packages when they are only optional peers

[`.github/workflows/review-gate.yml`](../../.github/workflows/review-gate.yml) runs on pull requests and pull request reviews. Its check `No failing reviews` fails while a reviewer's newest approval-bearing review is `CHANGES_REQUESTED`. A later comment does not clear that request. A later `APPROVED` or `DISMISSED` review does.

CI does **not** run lint or a production build. Node version in CI is 24; `.nvmrc` is 20.

Those four checks are required on `main`. An evidence-presence check is not required until that job exists. The ruleset has no bypass actors. Low and medium risk pull requests auto-merge after the checks are green. Sensitive paths, listed in [`.github/CODEOWNERS`](../../.github/CODEOWNERS), still need a human merge. See [`.agents/git-flow.md`](../../.agents/git-flow.md).

## Coverage of the product

Ported server tests cover email adapters, KV, R2, schema, and tenant persistence **in isolation**. Use cases and live Drizzle repositories have no dedicated tests. Root Start storage-route tests assert session, ban, admin, and avatar-ownership checks. Root route tests cover public/auth pages, app shell guards, and several UI primitives.

## Lint / format

ESLint is not installed and no `eslint.config.*` exists. Prettier and Stylelint configs exist without packages or scripts. Lint repair stays on later tooling work.
