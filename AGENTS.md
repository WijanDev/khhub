# KH Hub agent guide

README for coding agents. Humans start at [README.md](README.md) and [docs/docs.md](docs/docs.md).

## Product

KH Hub is an internal congregation manager. The running code is a TypeScript app that is being unified into **one TanStack Start Worker** at the repo root. Until that cutover finishes, source still lives in `apps/api`, `apps/web`, and `packages/shared`.

Target process: [roadmap/unify-tanstack-start.md](roadmap/unify-tanstack-start.md).

Public hosting and deploy work stay parked until the local app is stable and secure.

## Source of truth

| Kind | Location |
| --- | --- |
| Agent operating system | [`.agents/`](.agents/README.md) |
| Product and architecture docs | [`docs/docs.md`](docs/docs.md) |
| Feature docs | [`docs/features/`](docs/features/) |
| Use-case docs | [`docs/use-cases/`](docs/use-cases/README.md) |
| Work tracking | [`roadmap/`](roadmap/roadmap.md) until local tickets are retired |
| Jira writing | [`.agents/skills/write-jira-ticket/SKILL.md`](.agents/skills/write-jira-ticket/SKILL.md) |
| Feature plans | [`roadmap/plans/`](roadmap/plans/README.md) |
| Independent reviews | [`roadmap/reviews/`](roadmap/reviews/README.md) |
| Ticket evidence | [`evidence/`](evidence/README.md) |

Do not invent a second docs system. Documentation lives under `docs/`: start at [`docs/docs.md`](docs/docs.md), then [`docs/features/`](docs/features/) and [`docs/use-cases/`](docs/use-cases/README.md). Name those files by feature or use-case name. Do not name documentation by Jira key, and do not put Jira keys into `docs/`.

The live ticket contract is the Jira work item. The orchestrator defines that contract with the human and writes it with `write-jira-ticket`. Later agents receive the Jira key. `docs/use-cases/` stays product documentation. Local `roadmap/` tickets stay until a later ticket remaps ids and retires those files.

Cursor also applies [`.cursor/rules/development-loop.mdc`](.cursor/rules/development-loop.mdc).

Git flow: [`.agents/git-flow.md`](.agents/git-flow.md). `main` is the live integration line and the GitHub default branch. Ticket branches are `feat/KH-XXX-slug`. PRs target `main`.

## Human entry point

Feature work starts with the [`plan-feature`](.agents/skills/plan-feature/SKILL.md) skill. That orchestrator writes the plan, defines the contract with the human, writes the contract to Jira with [`write-jira-ticket`](.agents/skills/write-jira-ticket/SKILL.md), waits for the human to confirm the plan, then launches a separate implementer. After a passing independent review, the orchestrator launches a synchronizer. Later agents receive the Jira key.

Roles: [`.agents/roles.md`](.agents/roles.md). The orchestrator must be a proposing model with effort at least `high`, minimum Grok, not Composer. Implementer, reviewer, and synchronizer may use any model that stays faithful to the confirmed plan and context.

## Mandatory development loop

Every implementation task follows [`.agents/workflow.md`](.agents/workflow.md):

1. Plan the feature with `plan-feature`, check dependencies, save the plan, write the Jira contract with `write-jira-ticket`, and wait for human confirmation
2. Keep `docs/use-cases/` as product documentation. If the Jira contract or acceptance criteria are unclear, ask the human before locking them
3. Check industry and project practices. Report differences; do not assume a side
4. Implement with TDD: failing tests first, then the code
5. Cover new or changed use cases with tests and run them
6. Leave evidence under `evidence/<ticket-id>/`
7. Update the implicated `docs/` files
8. Keep the ticket `in-progress` and update `roadmap/roadmap.md`
9. Launch a new reviewer for every review attempt until a review file passes
10. The synchronizer opens the PR, checks CI, waits for the merge to `main`, then moves the ticket to `done/`

A task is not done if tests, evidence, docs, roadmap, independent review, PR, CI, or merge were skipped.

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
- The implementer never calls `write-use-case`.
- The reviewer is never the implementer and never a previous reviewer on the same ticket.
- Developing a ticket through this loop includes the pull request after a clean independent review. Do not commit unrelated work.
- Prefer Context7 or official docs before using a library API.
- After UI changes, leave evidence and verify the affected flow when tools are available.
- No agent merges. Today a human merges. Auto-merge waits for [KH-110](roadmap/backlog/KH-110-enable-github-automerge.md).
- Do not migrate to Vite+ until Start unification (KH-021–KH-030) is done. The future toolchain ticket is KH-109: Vite+ plus Vitest browser mode, with Playwright as the browser provider.
- Do not start public hosting or deploy work until the local app is stable and secure.

## Skills

Project skills live in [`.agents/skills/`](.agents/skills/). Load the matching skill before doing that kind of work:

- `plan-feature` — orchestrator: dependencies, plan, human confirmation, launch implementer and synchronizer
- `write-jira-ticket` — orchestrator only: write or update a KH Jira work item as the live ticket contract
- `write-use-case` — orchestrator only: define or update product use-case documentation
- `develop-feature` — implementer: TDD, code, docs, evidence, in-progress state, launch reviewers
- `review-practices` — check practices and report differences
- `sync-docs-roadmap` — update docs and in-progress roadmap state
- `capture-evidence` — store ticket proof under `evidence/<ticket-id>/`
- `review-change` — independent reviewer; write `roadmap/reviews/KH-XXX/attempt-N.md`
- `synchronize` — PR, CI, wait for merge, move ticket to `done/`
