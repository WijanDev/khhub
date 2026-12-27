# Testing and quality stack

## Tools

| Tool | Where |
| --- | --- |
| Vitest 5 | Root [`vitest.config.ts`](../../vitest.config.ts) |
| `@vitest/coverage-v8` | Coverage |
| `@vitest/ui` | Optional UI |
| Testing Library + jsdom | Route and page tests, through file-level `@vitest-environment jsdom` comments |
| Vite+ | Later toolchain ([KH-33](https://wijandev.atlassian.net/browse/KH-33)) |
| Vitest browser mode | Later browser runner after KH-33; Playwright is the provider |
| Ticket evidence | Put on the pull request linked to the Jira ticket |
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
| Ticket evidence | Tests, HTTP transcripts, screenshots, CLI output | Pull request linked to the Jira ticket |

Test definitions and evidence stay separate: specs live in the test tree; proving artifacts go on the pull request linked to the Jira ticket. Prefer more proof, and prefer E2E proof. Do not commit evidence to git.

Server setup mocks D1/KV: [`tests/server/test-utils/setup.ts`](../../tests/server/test-utils/setup.ts).  
Route setup: [`tests/routes/test-utils/setup.ts`](../../tests/routes/test-utils/setup.ts).

Run from the repo root:

```bash
npm test
npm run test:coverage
```

## CI

On push to `main` and on pull requests, [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) runs four jobs:

1. `npm ci --ignore-scripts`, then `npm run test:coverage` (`Run Tests & Coverage`)
2. SonarQube Cloud secretless analysis in that same job (`sonarqube-auth-action` exchanges a GitHub OIDC token; no stored `SONARCLOUD_TOKEN`). The check name is `SonarCloud Code Analysis`
3. A second job generates the route tree with `node scripts/generate-route-tree.mjs`, then runs `npm run typecheck` (`Typecheck`). `src/routeTree.gen.ts` stays gitignored. `@types/react`, `@types/react-dom`, and `@types/node` are direct dev dependencies so that job can see JSX and Node types. npm 11 does not install those packages when they are only optional peers
4. A third job builds the Cloudflare Worker bundle (`Worker bundle`). It runs `npm run build` (`vite build` through the Cloudflare Vite plugin), then `npx cf deploy --dry-run` against `.cloudflare/output`. That dry-run validates the Worker bundle and does not deploy. A failed Vite build or `cf` dry-run fails the pull request. This job is not a standalone Node server build
5. A fourth job reports dependency vulnerabilities (`Dependency audit`). It runs `npm ci --ignore-scripts`, then `node scripts/npm-audit-report.mjs`, which runs `npm audit` and writes the vulnerability counts and package findings to the job log and the GitHub step summary. Findings stay in the report. The job does not run `npm audit fix` and does not fail only because the lockfile already has advisories. Dependabot alerts stay off until a repository administrator enables them.

[`.github/workflows/review-gate.yml`](../../.github/workflows/review-gate.yml) runs on pull requests and pull request reviews. Its check `No failing reviews` fails while a reviewer's newest approval-bearing review is `CHANGES_REQUESTED`. A later comment does not clear that request. A later `APPROVED` or `DISMISSED` review does.

[`.github/workflows/jira-key.yml`](../../.github/workflows/jira-key.yml) runs on pull requests, including title edits. Its check `Jira key` runs `node scripts/check-jira-key.mjs` and fails when the pull request title or a non-merge commit message has no unpadded Jira key. GitHub Free does not autolink Jira keys. This is a check, not an autolink.

[`.github/workflows/release-notes.yml`](../../.github/workflows/release-notes.yml) runs when a pull request closes against `main`. If that pull request merged, the job publishes a GitHub Release whose notes GitHub generates from merged pull requests. See [release notes](../features/release-notes.md).

[`.github/workflows/auto-merge.yml`](../../.github/workflows/auto-merge.yml) queues auto-merge with the repository secret `AUTO_MERGE_TOKEN`. The job fails when that secret is missing and does not fall back to `GITHUB_TOKEN`, so a completed auto-merge can still start release notes, CI on `main`, and Sonar on `main`.

CI does **not** run lint. Node version in CI is 26; `.nvmrc` is 26. Coverage is collected for SonarCloud. CI does not add a coverage gate.

Those four checks are required on `main`: `Run Tests & Coverage`, `SonarCloud Code Analysis`, `Typecheck`, and `No failing reviews`. `Worker bundle` runs on every pull request and fails that pull request when the bundle build fails. It is not a required status check until a later admin change adds it. `Dependency audit` also runs on every pull request and reports `npm audit` findings. It is not a required status check until a later admin change adds it. `Jira key` also runs on every pull request and fails that pull request when the title or a commit message has no unpadded Jira key. It is not a required status check until a later admin change adds it. An evidence-presence check is not required until that job exists. The ruleset has no bypass actors. Low and medium risk pull requests auto-merge after the checks are green. Sensitive paths, listed in [`.github/CODEOWNERS`](../../.github/CODEOWNERS), still need a human merge. See [`.agents/git-flow.md`](../../.agents/git-flow.md).

## Coverage of the product

Ported server tests cover email adapters, KV, R2, schema, and tenant persistence **in isolation**. Use cases and live Drizzle repositories have no dedicated tests. Root Start storage-route tests assert session, ban, admin, and avatar-ownership checks. Root route tests cover public/auth pages, app shell guards, and several UI primitives.

## Lint / format

ESLint is not installed and no `eslint.config.*` exists. Prettier and Stylelint configs exist without packages or scripts. Lint repair stays on later tooling work.
