# Testing and quality stack

## Tools

| Tool | Where |
| --- | --- |
| Vite+ 1.12 | Root [`vite.config.ts`](../../vite.config.ts); `vp` CLI from `vite-plus` |
| Vitest 5 | Bundled by Vite+; root [`vitest.config.ts`](../../vitest.config.ts) stays separate so Cloudflare Worker plugins do not load in Node tests |
| `@vitest/coverage-v8` | Coverage, pinned to the bundled Vitest version |
| `@vitest/ui` | Optional UI |
| Testing Library + jsdom | Route and page tests, through file-level `@vitest-environment jsdom` comments |
| Oxlint / Oxfmt | `lint` and `fmt` blocks in [`vite.config.ts`](../../vite.config.ts) |
| Vitest browser mode | [`tests/browser/`](../../tests/browser/); Playwright is the provider, not a second runner ([KH-32](https://linear.app/kingdom-hall-hub/issue/KH-32)) |
| Ticket evidence | Put on the pull request linked to the Linear issue |
| GitHub Actions | [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) |
| SonarCloud | [`sonar-project.properties`](../../sonar-project.properties) |

Root Vite+ runs `tests/`. Shared and server unit tests live in `tests/`. Test imports use `vite-plus/test`.

## How tests are organized

| Layer | Environment | Location |
| --- | --- | --- |
| Shared | Node | `tests/shared/**` |
| Server domain | Node | `tests/server/**` |
| Root scaffold | Node | `tests/scaffold/**` |
| Root file routes | Node inventory + jsdom pages | `tests/routes/**` |
| Auth, functions, storage | Node | `tests/auth/**`, `tests/functions/**`, `tests/storage/**` |
| Browser E2E | Vitest browser mode | `tests/browser/**`; Playwright provider against `http://localhost:3000` |
| Ticket evidence | Tests, HTTP transcripts, screenshots, CLI output | Pull request linked to the Linear issue |

Test definitions and evidence stay separate: specs live in the test tree; proving artifacts go on the pull request linked to the Linear issue. Prefer more proof, and prefer E2E proof. Do not commit evidence to git.

Server setup mocks D1/KV: [`tests/server/test-utils/setup.ts`](../../tests/server/test-utils/setup.ts).  
Route setup: [`tests/routes/test-utils/setup.ts`](../../tests/routes/test-utils/setup.ts).

Run from the repo root:

```bash
npm test
npm run test:coverage
npm run lint
npm run fmt
```

`npm test` and `npm run test:coverage` wrap `vp test`. CI keeps those npm scripts. The same suite runs Node specs and Vitest browser-mode specs. Browser specs open the local Start app on `http://localhost:3000`. Playwright is installed as `@vitest/browser-playwright` plus `playwright`. After `npm install`, the `prepare` script runs `playwright install --only-shell chromium`. CI uses `npm ci --ignore-scripts`, so the test job installs Chromium with `npx playwright install --with-deps chromium` before `npm run test:coverage`.

## CI

On push to `main` and on pull requests, [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) runs three jobs:

1. `npm ci --ignore-scripts`, `npx playwright install --with-deps chromium`, then `npm run test:coverage` (`Run Tests & Coverage`). That suite includes Vitest browser mode against the local app on port 3000
2. SonarQube Cloud secretless analysis in that same job (`sonarqube-auth-action` exchanges a GitHub OIDC token; no stored `SONARCLOUD_TOKEN`). The check name is `SonarCloud Code Analysis`
3. A second job generates the route tree with `node scripts/generate-route-tree.mjs`, then runs `npm run typecheck` (`Typecheck`). `src/routeTree.gen.ts` stays gitignored. `@types/react`, `@types/react-dom`, and `@types/node` are direct dev dependencies so that job can see JSX and Node types. npm 11 does not install those packages when they are only optional peers
4. A third job builds the Cloudflare Worker bundle (`Worker bundle`). It runs `npm run build` (`vp build` through the Cloudflare Vite plugin), then `npx cf deploy --dry-run` against `.cloudflare/output`. That dry-run validates the Worker bundle and does not deploy. A failed Vite build or `cf` dry-run fails the pull request. This job is not a standalone Node server build

Dependency vulnerabilities are reported by Dependabot. [`.github/dependabot.yml`](../../.github/dependabot.yml) opens weekly grouped version-update pull requests for npm and GitHub Actions. Dependabot alerts and Dependabot security updates are repository admin settings. CI does not run `npm audit`, and a vulnerability finding does not fail CI or block merge.

[`.github/workflows/review-gate.yml`](../../.github/workflows/review-gate.yml) runs on pull requests and pull request reviews. Its check `No failing reviews` fails while a reviewer's newest approval-bearing review is `CHANGES_REQUESTED`. A later comment does not clear that request. A later `APPROVED` or `DISMISSED` review does.

[`.github/workflows/jira-key.yml`](../../.github/workflows/jira-key.yml) runs on pull requests, including title edits. Its check `Linear key` runs `node scripts/check-jira-key.mjs` and fails when the pull request title or a non-merge commit message has no unpadded Linear key. A pull request whose author is `dependabot[bot]` passes without a `KH-N` key. Human and other bot pull requests still need the key. GitHub Free does not autolink Linear keys. This is a check, not an autolink.

[`.github/workflows/release-notes.yml`](../../.github/workflows/release-notes.yml) runs when a pull request closes against `main`. If that pull request merged, the job publishes a GitHub Release whose notes GitHub generates from merged pull requests. See [release notes](../features/release-notes.md).

[`.github/workflows/auto-merge.yml`](../../.github/workflows/auto-merge.yml) queues auto-merge with the repository secret `AUTO_MERGE_TOKEN`. The job fails when that secret is missing and does not fall back to `GITHUB_TOKEN`, so a completed auto-merge can still start release notes, CI on `main`, and Sonar on `main`.

CI does **not** run lint. Node version in CI is 26; `.nvmrc` is 26. Coverage is collected for SonarCloud. Coverage is evaluated in the Sonar quality gate. `main` must pass that gate. CI does not add a coverage gate.

Those four checks are required on `main`: `Run Tests & Coverage`, `SonarCloud Code Analysis`, `Typecheck`, and `No failing reviews`. `Worker bundle` runs on every pull request and fails that pull request when the bundle build fails. It is not a required status check until a later admin change adds it. `Linear key` also runs on every pull request and fails that pull request when the title or a commit message has no unpadded Linear key, unless the author is `dependabot[bot]`. It is not a required status check until a later admin change adds it. An evidence-presence check is not a required status check. Ticket proof stays on the pull request linked to the Linear issue. The ruleset has no bypass actors. Low and medium risk pull requests auto-merge after the checks are green. Sensitive paths, listed in [`.github/CODEOWNERS`](../../.github/CODEOWNERS), still need a human merge. See [`.agents/git-flow.md`](../../.agents/git-flow.md).

## Coverage of the product

Ported server tests cover email adapters, KV, R2, schema, and tenant persistence. Use cases, Drizzle repositories, query helpers, and remaining auth and app pages have dedicated tests. Root Start storage-route tests assert session, ban, admin, and avatar-ownership checks. Root route tests cover public/auth pages, app shell guards, and several UI primitives.

## Lint / format

Oxlint and Oxfmt run through Vite+. `npm run lint` wraps `vp lint`. `npm run fmt` wraps `vp fmt`. `npm run check` wraps `vp check`. CI still does not run lint. Stylelint config exists without a package or script.
