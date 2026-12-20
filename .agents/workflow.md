# Autonomous development workflow

Use this loop for every implementation, bugfix, refactor, or migration ticket. Do not start coding from a vague request.

Roles: [roles.md](roles.md). Humans start at [skills/plan-feature/SKILL.md](skills/plan-feature/SKILL.md). The orchestrator writes use cases and [`roadmap/plans/KH-XXX.md`](../roadmap/plans/README.md), waits for human confirmation, then launches a separate implementer. The implementer runs [skills/develop-feature/SKILL.md](skills/develop-feature/SKILL.md). A new reviewer runs [skills/review-change/SKILL.md](skills/review-change/SKILL.md) on every attempt. After a pass, the orchestrator launches [skills/synchronize/SKILL.md](skills/synchronize/SKILL.md).

Copy and track:

```
- [ ] 0. Plan, dependencies, and human confirmation
- [ ] 1. Intake and ticket
- [ ] 2. Use case
- [ ] 3. Practices review
- [ ] 4. Implementation (TDD)
- [ ] 5. Tests
- [ ] 6. Evidence
- [ ] 7. Documentation
- [ ] 8. In-progress roadmap state
- [ ] 9. Independent review loop
- [ ] 10. Synchronize PR, CI, merge, done
```

## 0. Plan and confirmation

1. Follow [skills/plan-feature/SKILL.md](skills/plan-feature/SKILL.md). The orchestrator must be a proposing model: effort at least `high`, minimum Grok, not Composer. If the session does not qualify, stop.
2. Check `Depends on`. Block the ticket if a dependency is not in `roadmap/done/`. If dependencies cycle, stop and unify those tickets.
3. `Parent` is a tracker, not a blocking dependency. Do not implement a parent as one slice.
4. Write the plan to `roadmap/plans/KH-XXX.md` from [templates/feature-plan.md](templates/feature-plan.md).
5. If a product decision is missing, keep the plan file, move the ticket to `roadmap/blocked/`, and stop.
6. Show the human the plan and use cases. Wait for confirmation. Do not launch the implementer in that same turn.
7. After confirmation, launch one implementer and pass `roadmap/plans/KH-XXX.md`. The orchestrator does not implement.

A self-scored confidence percentage is not confirmation.

## 1. Intake and ticket

1. Read [`AGENTS.md`](../AGENTS.md), [`docs/docs.md`](../docs/docs.md), and [`roadmap/roadmap.md`](../roadmap/roadmap.md).
2. Find the matching ticket under `roadmap/todo/` or `roadmap/backlog/`. If none exists, create one from [templates/ticket.md](templates/ticket.md).
3. The implementer moves the ticket file to `roadmap/in-progress/`, sets `Status: in-progress`, and updates `roadmap/roadmap.md`.
4. If the ticket is blocked on a product decision or an unfinished dependency, it stays in `roadmap/blocked/`.

One ticket at a time unless the user asks for a batch.

Open `feat/KH-XXX-slug` from `main` as described in [git-flow.md](git-flow.md).

## 2. Use case

The orchestrator writes or updates use cases. The implementer never calls `write-use-case`.

If the work adds or changes user-visible or server behavior:

1. Follow [skills/write-use-case/SKILL.md](skills/write-use-case/SKILL.md).
2. Create or update a file under [`docs/use-cases/`](../docs/use-cases/README.md) from [templates/use-case.md](templates/use-case.md).
3. Give it a stable ID (`UC-AREA-NNN`).
4. List actors, preconditions, main flow, failure flows, authorization, and acceptance tests.
5. If any of those points is unclear, ask the human before locking the use case.

Do not implement a new use case that has no written acceptance criteria.

A chore with no behavior change may skip a new use case. Say so in the ticket notes. It still leaves evidence of the chore unless the notes record why nothing is observable.

## 3. Practices review

Before writing code, follow [skills/review-practices/SKILL.md](skills/review-practices/SKILL.md) and [practices.md](practices.md).

- Read the relevant `docs/stack/` and `docs/architecture/` pages.
- Look up current library docs for any API you will call.
- If current code, docs, the plan, and library guidance differ, report the difference and wait. Do not assume a side.

## 4. Implementation

- Change only what the confirmed use case, ticket, and plan require.
- Follow the architecture target in [`roadmap/unify-tanstack-start.md`](../roadmap/unify-tanstack-start.md) for new work, unless a reported difference is still open.
- Keep authorization on the server boundary.
- Do not leave debug logs, unused Hono routes, or placeholder handlers.
- Do not start public hosting or deploy work until the local app is stable and secure.

## 5. Tests

Use TDD. Write the failing acceptance tests first, then the code that makes them pass.

| Layer | Where tests live today | After Start unification |
| --- | --- | --- |
| Shared / server unit | `apps/api/tests`, `packages/shared` | `tests/` |
| UI / route | `apps/web/tests` | `tests/` |
| Browser E2E | Browser captures until KH-109 | Vitest browser mode on Vite+ |
| Use case acceptance | Map each UC acceptance item to at least one test | Same |
| Ticket evidence | [`evidence/<ticket-id>/`](../evidence/README.md) | Same |

Minimum for a new use case:

- Happy path
- Authn/authz failure when the use case is private
- One important validation or not-found path

Run the relevant suite (`npm test`, `npm run test:api`, or `npm run test:web`) and fix failures before continuing.

## 6. Evidence

Evidence is any proof that the ticket is resolved: green tests, `curl`, a Postman run, screenshots, CLI output, or a combination. Prefer more proof, and prefer E2E proof.

Follow [skills/capture-evidence/SKILL.md](skills/capture-evidence/SKILL.md) and [`evidence/README.md`](../evidence/README.md).

## 7. Documentation

Follow [skills/sync-docs-roadmap/SKILL.md](skills/sync-docs-roadmap/SKILL.md).

Update every implicated file:

- [`docs/docs.md`](../docs/docs.md) if status or stack changed
- `docs/features/**` for the touched feature
- `docs/architecture/**` or `docs/stack/**` if design or tooling changed
- [`docs/use-cases/`](../docs/use-cases/README.md) for the use case

Docs describe the code as it is after the change.

## 8. Roadmap during implementation

In the same change set:

- Update the ticket outcome, references, and status line
- Keep the ticket in `in-progress/`
- Update [`roadmap/roadmap.md`](../roadmap/roadmap.md) tables
- Add follow-up tickets for leftover work instead of silently expanding scope

`roadmap/` is the ticket store. There is no external tracker yet.

## 9. Independent review

The implementer launches a **new** reviewer for each attempt. Follow [skills/review-change/SKILL.md](skills/review-change/SKILL.md).

The reviewer writes `roadmap/reviews/KH-XXX/attempt-N.md` and does not fix the code.

If the review fails:

1. The implementer fixes the findings
2. Re-runs the affected tests and refreshes evidence
3. Launches a different reviewer

Repeat until a reviewer writes `pass`. Do not commit a failing review. Do not reuse a reviewer agent.

## 10. Synchronize

After a pass, the orchestrator launches the synchronizer.

1. Commit if needed, push, open a pull request against `main`
2. Wait for CI
3. Wait for the human merge to `main`
4. Move the ticket to `done/` and update `roadmap/roadmap.md`

The ticket is not done when the PR opens. It is done when `main` contains the merge.

## Done criteria

The synchronizer can move the ticket to `roadmap/done/` only when:

- Use case acceptance criteria are met or explicitly deferred in a new ticket
- Tests for new/changed use cases pass
- Evidence exists under `evidence/<ticket-id>/`, or a recorded skip
- Docs match the code
- An independent reviewer wrote a passing review file
- The pull request exists and CI passed
- The pull request is merged to `main`
- Roadmap index and ticket location match
- The user was notified
- No unrelated files were changed

If any item fails, leave the ticket in `in-progress/` and report the gap.
