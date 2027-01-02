# KH Hub agent guide

README for coding agents. Humans start at [README.md](README.md) and [docs/docs.md](docs/docs.md).

## Product

KH Hub is an internal congregation manager. The running code is **one TanStack Start Worker** at the repo root. Local tooling is unified. Current-state docs describe that Start app. [UC-PLAT-001](docs/use-cases/platform/UC-PLAT-001-unify-tanstack-start.md) is implemented.

The unification process record is [roadmap/unify-tanstack-start.md](roadmap/unify-tanstack-start.md).

Public hosting and deploy work stay parked until the local app is stable and secure.

## Source of truth

| Kind | Location |
| --- | --- |
| Agent operating system | [`.agents/`](.agents/README.md) |
| Product and architecture docs | [`docs/docs.md`](docs/docs.md) |
| Feature docs | [`docs/features/`](docs/features/) |
| Use-case docs | [`docs/use-cases/`](docs/use-cases/README.md) |
| Work tracking | [Linear team KH Hub](https://linear.app/kingdom-hall-hub/team/KH/overview) |
| Linear writing | [`.agents/skills/write-linear-ticket/SKILL.md`](.agents/skills/write-linear-ticket/SKILL.md) |
| Feature plans | Linear issue and the orchestrator handoff. Do not commit plans to git |
| Independent reviews | The pull request. Do not commit review files to git |
| Unification process | [`roadmap/unify-tanstack-start.md`](roadmap/unify-tanstack-start.md) |
| Ticket evidence | Put on the pull request linked to the Linear issue. Do not commit evidence to git |

Do not invent a second docs system. Documentation lives under `docs/`: start at [`docs/docs.md`](docs/docs.md), then [`docs/features/`](docs/features/) and [`docs/use-cases/`](docs/use-cases/README.md). Name those files by feature or use-case name. Do not name documentation by a Linear key.

The only ticket store is Linear team KH Hub, workspace `kingdom-hall-hub`. The only ticket id is the Linear key `KH-n`. The orchestrator defines that contract with the human and writes it with `write-linear-ticket`. Later agents receive the Linear key and load the issue from Linear. `docs/use-cases/` stays product documentation. Do not create a local ticket file. If Linear cannot be read, stop. Do not invent a local ticket, plan-only substitute, or other local ticket state.

Cursor also applies [`.cursor/rules/development-loop.mdc`](.cursor/rules/development-loop.mdc).

Git flow: [`.agents/git-flow.md`](.agents/git-flow.md). `main` is the live integration line and the GitHub default branch. Ticket branches are `feat/KH-<linear-key>-slug`. PRs target `main`.

## Human entry point

Feature work starts with the [`plan-feature`](.agents/skills/plan-feature/SKILL.md) skill. That orchestrator loads the Linear issue, writes the plan, defines the contract with the human, writes the contract to Linear with [`write-linear-ticket`](.agents/skills/write-linear-ticket/SKILL.md), waits for the human to confirm the plan, then launches a separate implementer. After a passing independent review, the orchestrator launches a synchronizer. Later agents receive the Linear key.

Roles: [`.agents/roles.md`](.agents/roles.md). The orchestrator must be a proposing model with effort at least `high`, minimum Grok, not Composer. Implementer, reviewer, and synchronizer may use any model that stays faithful to the confirmed plan and context.

## Mandatory development loop

Every implementation task follows [`.agents/workflow.md`](.agents/workflow.md):

1. Plan the feature with `plan-feature`, load the Linear issue, check dependencies in Linear, keep the plan out of git, write the Linear contract with `write-linear-ticket`, and wait for human confirmation
2. Keep `docs/use-cases/` as product documentation. If the Linear contract or acceptance criteria are unclear, ask the human before locking them
3. Check industry and project practices. Report differences; do not assume a side
4. Implement with TDD: failing tests first, then the code
5. Cover new or changed use cases with tests and run them
6. Put evidence on the pull request linked to the Linear issue. Do not commit evidence, plans, or reviews to git
7. Update the implicated `docs/` files
8. Do not create a local ticket file. Linear holds the ticket. Planning start and implementation start move the issue to In Progress. Put the unpadded Linear key on the branch, the commit message, and the pull request title. Linear GitHub rules move it to In Review when the pull request opens, and to Done only after the merge to `main`. Agents do not mark Done
9. Launch a new reviewer for every review attempt until a review passes. Record the review on the pull request once that pull request exists
10. The synchronizer opens the PR, checks CI, and waits for the merge to `main`

A task is not done if tests, evidence, docs, independent review, PR, CI, or merge were skipped.

## Commands

```bash
npm install
npm run db:migrate
npm run dev
npm test
npm run typecheck
```

Local Start app: `http://localhost:3000`. Local D1, KV, and R2 state lives in root `.wrangler/`. Plugin 2 `persistState` keeps that path.

## Hard rules

- Keep secrets out of git. Local secrets live in root `.dev.vars`.
- Do not mount new work on Hono. New server behavior belongs on the Start server boundary.
- Server functions and server routes are the data boundary. A UI route guard is not authorization.
- The implementer never calls `write-use-case`.
- The reviewer is never the implementer and never a previous reviewer on the same ticket.
- Developing a ticket through this loop includes the pull request after a clean independent review. Do not commit unrelated work.
- Prefer Context7 or official docs before using a library API.
- After UI changes, leave evidence and verify the affected flow when tools are available.
- No agent merges a pull request. GitHub auto-merge queues low and medium risk changes and merges them after the required checks are green and no review requests changes. Nobody can bypass those checks. A human merge stays mandatory for sensitive paths: auth and session, D1 migrations, `.github/workflows/**`, Wrangler and secrets config, and agent permissions and branch rules. See [`.agents/git-flow.md`](.agents/git-flow.md).
- The local toolchain is Vite+ ([KH-33](https://linear.app/kingdom-hall-hub/issue/KH-33)). Vitest browser mode uses Playwright as the provider ([KH-32](https://linear.app/kingdom-hall-hub/issue/KH-32)). Browser specs live in `tests/browser/` and run with `npm test`.
- Do not start public hosting or deploy work until the local app is stable and secure.
- If Linear cannot be read, stop. Do not invent a local ticket file.
- Do not commit ticket evidence, feature plans, or review files. Put future evidence on the pull request linked to the Linear issue.

## Skills

Project skills live in [`.agents/skills/`](.agents/skills/). Load the matching skill before doing that kind of work:

- `plan-feature` — orchestrator: Linear issue, dependencies, plan, human confirmation, launch implementer and synchronizer
- `write-linear-ticket` — orchestrator only: write or update a KH Linear issue as the live ticket contract
- `write-use-case` — orchestrator only: define or update product use-case documentation
- `develop-feature` — implementer: TDD, code, docs, evidence, launch reviewers
- `review-practices` — check practices and report differences
- `sync-docs-roadmap` — update docs. Do not write a local ticket file
- `capture-evidence` — put ticket proof on the pull request linked to the Linear issue
- `review-change` — independent reviewer; record the result on the pull request
- `synchronize` — PR, CI, wait for merge. Do not mark Done
