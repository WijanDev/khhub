# Autonomous development workflow

Use this loop for every implementation, bugfix, refactor, or migration ticket. Do not start coding from a vague request.

Roles: [roles.md](roles.md). Humans start at [skills/plan-feature/SKILL.md](skills/plan-feature/SKILL.md). The orchestrator loads the work item from Jira, defines the contract with the human, writes it to Jira with [skills/write-jira-ticket/SKILL.md](skills/write-jira-ticket/SKILL.md), keeps the plan out of git, waits for human confirmation, then launches a separate implementer. Later agents receive the Jira key. The implementer runs [skills/develop-feature/SKILL.md](skills/develop-feature/SKILL.md). A new reviewer runs [skills/review-change/SKILL.md](skills/review-change/SKILL.md) on every attempt. After a pass, the orchestrator launches [skills/synchronize/SKILL.md](skills/synchronize/SKILL.md).

The only ticket store is [Jira project KH](https://wijandev.atlassian.net/projects/KH). The only ticket id is the Jira key. If Jira cannot be read, stop. Do not create a local ticket file or any other local ticket state.

Copy and track:

```
- [ ] 0. Plan, dependencies, and human confirmation
- [ ] 1. Intake from Jira
- [ ] 2. Jira contract and product docs
- [ ] 3. Practices review
- [ ] 4. Implementation (TDD)
- [ ] 5. Tests
- [ ] 6. Evidence
- [ ] 7. Documentation
- [ ] 8. No local ticket file
- [ ] 9. Independent review loop
- [ ] 10. Synchronize PR, CI, and merge
```

## 0. Plan and confirmation

1. Follow [skills/plan-feature/SKILL.md](skills/plan-feature/SKILL.md). The orchestrator must be a proposing model: effort at least `high`, minimum Grok, not Composer. If the session does not qualify, stop.
2. Load each dependency from Jira by key. Block the ticket if a dependency is not done in Jira. If Jira cannot be read, stop. If dependencies cycle, stop and unify those tickets. Do not record the block as a local ticket file.
3. `Parent` is a tracker, not a blocking dependency. Do not implement a parent as one slice.
4. Write the plan from [templates/feature-plan.md](templates/feature-plan.md). Keep it on the Jira work item and in the orchestrator handoff. Do not commit the plan to git.
5. If a product decision is missing, keep the plan in the handoff and stop. Do not invent a local blocked ticket.
6. Show the human the plan and the Jira contract. Wait for confirmation. Do not launch the implementer in that same turn.
7. After confirmation, launch one implementer and pass the confirmed plan and the Jira key. The orchestrator does not implement.

A self-scored confidence percentage is not confirmation.

## 1. Intake

1. Read [`AGENTS.md`](../AGENTS.md) and [`docs/docs.md`](../docs/docs.md).
2. Load the work item from Jira by key. That issue is the contract. If Jira cannot be read, stop. Do not look for a local ticket file and do not create one.
3. If the ticket is blocked on a product decision or an unfinished Jira dependency, stop and tell the human. Do not write a local blocked file.

One ticket at a time unless the user asks for a batch.

Open `feat/KH-<jira-key>-slug` from `main` as described in [git-flow.md](git-flow.md).

## 2. Jira contract and product docs

The orchestrator defines the contract with the human and writes it to Jira with [skills/write-jira-ticket/SKILL.md](skills/write-jira-ticket/SKILL.md). The implementer never calls `write-use-case` and never invents ticket scope. Later agents receive the Jira key.

If the work adds or changes user-visible or server behavior:

1. Write the Jira work item with actor, goal, in/out of scope, authorization when private, acceptance criteria, and dependencies.
2. Keep [`docs/use-cases/`](../docs/use-cases/README.md) as product documentation, named by use-case name.
3. If actor, goal, scope, authorization, acceptance criteria, or definitions are unclear, ask the human before locking the contract.

Do not implement new behavior that has no written acceptance criteria on the Jira work item.

A chore with no behavior change may skip a new use-case doc. Say so in the Jira work item. It still leaves evidence of the chore unless the notes record why nothing is observable.

## 3. Practices review

Before writing code, follow [skills/review-practices/SKILL.md](skills/review-practices/SKILL.md) and [practices.md](practices.md).

- Read the relevant `docs/stack/` and `docs/architecture/` pages.
- Look up current library docs for any API you will call.
- If current code, docs, the plan, and library guidance differ, report the difference and wait. Do not assume a side.

## 4. Implementation

- Change only what the confirmed Jira contract and plan require.
- Follow the process record in [`roadmap/unify-tanstack-start.md`](../roadmap/unify-tanstack-start.md) when the work touches that migration, unless a reported difference is still open.
- Keep authorization on the server boundary.
- Do not leave debug logs, unused Hono routes, or placeholder handlers.
- Do not start public hosting or deploy work until the local app is stable and secure.

## 5. Tests

Use TDD. Write the failing acceptance tests first, then the code that makes them pass.

| Layer | Where tests live |
| --- | --- |
| Shared / server unit | `tests/` |
| UI / route | `tests/` |
| Browser E2E | Browser captures until [KH-33](https://wijandev.atlassian.net/browse/KH-33); Vitest browser mode on Vite+ after that |
| Use case acceptance | Map each UC acceptance item to at least one test |
| Ticket evidence | Put on the pull request linked to the Jira ticket |

Minimum for a new use case:

- Happy path
- Authn/authz failure when the use case is private
- One important validation or not-found path

Run `npm test` and fix failures before continuing.

## 6. Evidence

Evidence is any proof that the ticket is resolved: green tests, `curl`, a Postman run, screenshots, CLI output, or a combination. Prefer more proof, and prefer E2E proof.

Follow [skills/capture-evidence/SKILL.md](skills/capture-evidence/SKILL.md). Put the proof on the pull request linked to the Jira ticket. If that pull request does not exist yet, keep the proof in the handoff and post it on the pull request as soon as it is linked. Do not commit evidence to git.

## 7. Documentation

Follow [skills/sync-docs-roadmap/SKILL.md](skills/sync-docs-roadmap/SKILL.md).

Update every implicated file:

- [`docs/docs.md`](../docs/docs.md) if status or stack changed
- `docs/features/**` for the touched feature
- `docs/architecture/**` or `docs/stack/**` if design or tooling changed
- [`docs/use-cases/`](../docs/use-cases/README.md) for the use case

Docs describe the code as it is after the change.

## 8. No local ticket file

In the same change set:

- Keep the feature plan on the Jira work item and in the orchestrator handoff. Do not commit it to git
- Do not create, move, or edit a local ticket file
- Add follow-up work as new Jira issues instead of silently expanding scope
- Planning starts: move the work item to En curso. Implementation starts: move it to En curso if it is still Por hacer
- Put the unpadded Jira key on the branch, the commit message, and the pull request title
- Do not mark the work item Finalizado. Jira Automation does that only after the linked pull request merges to `main`

## 9. Independent review

The implementer launches a **new** reviewer for each attempt and passes the confirmed plan, the Jira key, and the attempt number. Follow [skills/review-change/SKILL.md](skills/review-change/SKILL.md).

The reviewer returns the result to the implementer and does not fix the code. After the pull request exists, that review is recorded on the pull request. Do not commit a review file to git.

If the review fails:

1. The implementer fixes the findings
2. Re-runs the affected tests and refreshes evidence
3. Launches a different reviewer

Repeat until a reviewer records `pass`. Do not reuse a reviewer agent.

## 10. Synchronize

After a pass, the orchestrator launches the synchronizer and passes the Jira key with the confirmed plan.

1. Commit if needed, push, open a pull request against `main`. Fill the body from `.github/pull_request_template.md`, including the Jira ticket and how to test
2. Wait for the required checks
3. Wait for the merge to `main`. GitHub auto-merge completes low and medium risk pull requests after those checks are green and no review requests changes. Sensitive paths wait for a human merge. The synchronizer does not run `gh pr merge`
4. Do not mark the Jira issue Finalizado

The ticket is not done when the PR opens. Opening the linked pull request moves the work item to En revisión. It is done when `main` contains the merge, and Jira Automation then moves it to Finalizado. Plan start, branch creation, and CI failure do not move it to Finalizado. When CI fails, Jira Automation comments on the work item and leaves the status unchanged. Nobody can bypass the required checks.

## Done criteria

The synchronizer reports the merge only when:

- The work item was loaded from Jira by key
- Jira acceptance criteria are met or explicitly deferred in a new Jira issue
- Tests for new or changed acceptance criteria pass
- Evidence is on the pull request linked to the Jira ticket, or a recorded skip
- Docs match the code
- An independent reviewer returned a passing review, and that review is recorded on the pull request
- The pull request exists and CI passed
- The pull request is merged to `main`
- No local ticket file was created
- The user was notified
- No unrelated files were changed
- No evidence, plan, or review file was committed to git

If Jira cannot be read at any step that needs the ticket, stop and report that gap. Do not invent local ticket state.
