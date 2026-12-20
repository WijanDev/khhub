# KH Hub agent guide

README for coding agents. Humans start at [README.md](README.md) and [docs/docs.md](docs/docs.md).

## Product

KH Hub is an internal congregation manager. The running code is a TypeScript Cloudflare app that is being unified into **one TanStack Start Worker** at the repo root. Until that cutover finishes, source still lives in `apps/api`, `apps/web`, and `packages/shared`.

Target process: [roadmap/unify-tanstack-start.md](roadmap/unify-tanstack-start.md).

## Source of truth

| Kind | Location |
| --- | --- |
| Agent operating system | [`.agents/`](.agents/README.md) |
| Product and architecture docs | [`docs/`](docs/docs.md) |
| Work tracking | [`roadmap/`](roadmap/roadmap.md) |
| Feature plans | [`roadmap/plans/`](roadmap/plans/README.md) |
| Use cases | [`docs/use-cases/`](docs/use-cases/README.md) |
| Visual evidence | [`evidence/`](evidence/README.md) |

Do not invent a second docs or ticket system.

Cursor also applies [`.cursor/rules/development-loop.mdc`](.cursor/rules/development-loop.mdc).

Git flow: [`.agents/git-flow.md`](.agents/git-flow.md). `main` is the live integration line and the GitHub default branch. Ticket branches are `feat/KH-XXX-slug`. PRs target `main`. Cloudflare Preview and production deploy wait for [KH-014](roadmap/backlog/KH-014-cloudflare-deploy.md).

## Human entry point

Feature work starts with the [`plan-feature`](.agents/skills/plan-feature/SKILL.md) skill. That skill writes `roadmap/plans/KH-XXX.md`, then launches a separate implementer agent with that path. The implementer runs [`develop-feature`](.agents/skills/develop-feature/SKILL.md) and loads the specialist skills.

## Mandatory development loop

Every implementation task follows [`.agents/workflow.md`](.agents/workflow.md):

1. Plan the feature with `plan-feature`, save `roadmap/plans/KH-XXX.md`, and hand that path to a separate implementer
2. Write or update the use case before coding new behavior
3. Check industry and project practices for the libraries involved
4. Implement the smallest complete slice
5. Cover new or changed use cases with tests and run them
6. Leave visual evidence for user-visible work under `evidence/<ticket-id>/`
7. Update the implicated `docs/` files
8. Update the implicated roadmap ticket and `roadmap/roadmap.md`
9. Review the change recursively and fix findings until the review is clean
10. Commit the clean change
11. Open a pull request and notify the user with the PR URL
12. Move the ticket to `done/` only when code, tests, evidence, docs, roadmap, commit, and PR agree

A task is not done if tests, evidence, docs, roadmap, review, commit, or PR were skipped.

## Commands

```bash
npm install
npm run db:migrate
npm run dev
npm test
npm run test:api
npm run test:web
npm run typecheck
```

Local API: `http://localhost:8787`. Local web: `http://localhost:5173`.

## Hard rules

- Keep secrets out of git. API secrets live in `apps/api/.dev.vars` (later root `.dev.vars`).
- Do not mount new work on Hono. New server behavior belongs on the Start unification path.
- Server functions and server routes are the data boundary. A UI route guard is not authorization.
- Developing a ticket through this loop includes the commit and pull request after a clean review. Do not commit unrelated work.
- Prefer Context7 or official docs before using a library API.
- After UI changes, leave visual evidence and verify the affected flow in the browser when tools are available.
- The implementing agent never merges. Today a human merges. Auto-merge waits for [KH-110](roadmap/backlog/KH-110-enable-github-automerge.md).
- Do not migrate to Vite+ until Start unification (KH-021–KH-030) is done. The future toolchain ticket is KH-109: Vite+ plus Vitest browser mode, with Playwright as the browser provider.

## Skills

Project skills live in [`.agents/skills/`](.agents/skills/). Load the matching skill before doing that kind of work:

- `plan-feature` — human entry point: save `roadmap/plans/KH-XXX.md`, then launch a separate implementer with that path
- `develop-feature` — end-to-end implementation loop run by that implementer
- `write-use-case` — define or update a use case
- `review-practices` — check industry and project practices
- `sync-docs-roadmap` — update docs and roadmap as part of the same change
- `capture-evidence` — store visual proof under `evidence/<ticket-id>/`
- `review-change` — recursive review until no findings remain
- `open-pull-request` — commit, open the PR, and notify the user
