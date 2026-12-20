# Autonomous development workflow

Use this loop for every implementation, bugfix, refactor, or migration ticket. Do not start coding from a vague request.

Humans start at [skills/plan-feature/SKILL.md](skills/plan-feature/SKILL.md). That skill writes [`roadmap/plans/KH-XXX.md`](../roadmap/plans/README.md), then launches a separate implementer with that path. The implementer runs [skills/develop-feature/SKILL.md](skills/develop-feature/SKILL.md) and loads the specialist skills.

Copy and track:

```
- [ ] 0. Plan and handoff
- [ ] 1. Intake and ticket
- [ ] 2. Use case
- [ ] 3. Practices review
- [ ] 4. Implementation
- [ ] 5. Tests
- [ ] 6. Visual evidence
- [ ] 7. Documentation
- [ ] 8. Roadmap
- [ ] 9. Recursive review
- [ ] 10. Commit
- [ ] 11. Pull request and notify
- [ ] 12. Done criteria
```

## 0. Plan and handoff

1. Follow [skills/plan-feature/SKILL.md](skills/plan-feature/SKILL.md).
2. Write the plan to `roadmap/plans/KH-XXX.md` from [templates/feature-plan.md](templates/feature-plan.md).
3. If a product decision is missing, keep the plan file, move the ticket to `roadmap/blocked/`, and stop.
4. Launch a separate implementer agent and pass `roadmap/plans/KH-XXX.md`. That agent runs `develop-feature` and calls the other skills. The planner does not implement. Do not start a second implementer for the same ticket.

## 1. Intake and ticket

1. Read [`AGENTS.md`](../AGENTS.md), [`docs/docs.md`](../docs/docs.md), and [`roadmap/roadmap.md`](../roadmap/roadmap.md).
2. Find the matching ticket under `roadmap/todo/` or `roadmap/backlog/`. If none exists, create one from [templates/ticket.md](templates/ticket.md).
3. Move the ticket file to `roadmap/in-progress/`, set `Status: in-progress`, and update the tables in `roadmap/roadmap.md`.
4. If the ticket is blocked on a product decision, move it to `roadmap/blocked/` and stop.

One ticket at a time unless the user asks for a batch.

Open `feat/KH-XXX-slug` from `main` as described in [git-flow.md](git-flow.md). Until `main` exists, keep work on the current integration branch and do not create a second long-lived branch.

## 2. Use case

If the work adds or changes user-visible or server behavior:

1. Follow [skills/write-use-case/SKILL.md](skills/write-use-case/SKILL.md).
2. Create or update a file under [`docs/use-cases/`](../docs/use-cases/README.md) from [templates/use-case.md](templates/use-case.md).
3. Give it a stable ID (`UC-AREA-NNN`).
4. List actors, preconditions, main flow, failure flows, authorization, and acceptance tests.

Do not implement a new use case that has no written acceptance criteria.

Pure chores (docs-only, rename, ticket grooming) may skip a new use case. Say so in the ticket notes.

## 3. Practices review

Before writing code, follow [skills/review-practices/SKILL.md](skills/review-practices/SKILL.md) and [practices.md](practices.md).

- Read the relevant `docs/stack/` and `docs/architecture/` pages.
- Look up current library docs for any API you will call.
- Record the chosen approach in the ticket or use case if it differs from the current code.

## 4. Implementation

- Change only what the use case and ticket require.
- Follow the architecture target in [`roadmap/unify-tanstack-start.md`](../roadmap/unify-tanstack-start.md) for new work.
- Keep authorization on the server boundary.
- Do not leave debug logs, unused Hono routes, or placeholder handlers.

## 5. Tests

New or changed use cases need automated coverage.

| Layer | Where tests live today | After Start unification |
| --- | --- | --- |
| Shared / server unit | `apps/api/tests`, `packages/shared` | `tests/` |
| UI / route | `apps/web/tests` | `tests/` |
| Browser E2E | Browser captures until KH-109 | Vitest browser mode on Vite+ |
| Use case acceptance | Map each UC acceptance item to at least one test | Same |
| Visual evidence | [`evidence/<ticket-id>/`](../evidence/README.md) | Same |

Minimum for a new use case:

- Happy path
- Authn/authz failure when the use case is private
- One important validation or not-found path

Run the relevant suite (`npm test`, `npm run test:api`, or `npm run test:web`) and fix failures before continuing.

## 6. Visual evidence

User-visible work needs proof that the flow works in a real browser.

Follow [skills/capture-evidence/SKILL.md](skills/capture-evidence/SKILL.md) and [`evidence/README.md`](../evidence/README.md).

- Test definitions stay in the test tree (`apps/*/tests` today; Vitest browser mode after KH-109).
- Evidence for the ticket goes in `evidence/<ticket-id>/`: a short `README.md` plus screenshots of the main path and one important failure or empty state when that state is part of the use case.
- Raw browser artifacts stay gitignored. Copy the screenshots that prove the ticket into `evidence/<ticket-id>/screenshots/`.
- Until KH-109, capture the same evidence with the available browser tools against the local app.
- Docs-only chores skip this step and say so in the ticket notes.

## 7. Documentation

Follow [skills/sync-docs-roadmap/SKILL.md](skills/sync-docs-roadmap/SKILL.md).

Update every implicated file:

- [`docs/docs.md`](../docs/docs.md) if status or stack changed
- `docs/features/**` for the touched feature
- `docs/architecture/**` or `docs/stack/**` if design or tooling changed
- [`docs/use-cases/`](../docs/use-cases/README.md) for the use case

Docs describe the code as it is after the change.

## 8. Roadmap

In the same change set:

- Update the ticket outcome, references, and status line
- Move the ticket file to the matching status folder when the done criteria pass
- Update [`roadmap/roadmap.md`](../roadmap/roadmap.md) tables
- Add follow-up tickets for leftover work instead of silently expanding scope

Keep the ticket in `in-progress/` until review, commit, and PR succeed.

## 9. Recursive review

Follow [skills/review-change/SKILL.md](skills/review-change/SKILL.md).

Review the working tree against the ticket, use case, tests, evidence, docs, and roadmap.

If the review finds a problem:

1. Fix it
2. Re-run the affected tests and refresh evidence if the UI changed
3. Review again

Repeat until the review reports no findings. Do not commit while findings remain.

## 10. Commit

After a clean review, commit the ticket change set.

- Asking to develop a ticket through this loop includes the commit at the end of a clean review
- One ticket, one coherent commit (or a short series if the user asked for a batch)
- Do not commit secrets, `.dev.vars`, raw browser artifacts, or unrelated dirty files
- Follow the repository commit-message style

## 11. Pull request and notify

Follow [skills/open-pull-request/SKILL.md](skills/open-pull-request/SKILL.md).

1. Push the branch
2. Open a pull request against `main`
3. Put the ticket ID, use cases, tests, and evidence paths in the PR body
4. Notify the user with the PR URL

The implementing agent never merges. Today a human merges. GitHub auto-merge waits for [KH-110](../roadmap/backlog/KH-110-enable-github-automerge.md).

## 12. Done criteria

The ticket can move to `roadmap/done/` only when:

- Use case acceptance criteria are met or explicitly deferred in a new ticket
- Tests for new/changed use cases pass
- Visual evidence exists for user-visible work
- Docs match the code
- Roadmap index and ticket location match
- Recursive review reported no findings
- The commit and pull request exist
- The user was notified with the PR URL
- No unrelated files were changed

If any item fails, leave the ticket in `in-progress/` and report the gap.
