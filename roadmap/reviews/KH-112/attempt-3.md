# Review — KH-112 attempt 3

- **Ticket:** KH-112
- **Jira:** KH-43
- **Plan:** `roadmap/plans/KH-112.md`
- **Reviewer:** new agent for this attempt
- **Result:** pass
- **Date:** 2026-12-20

## Checked

- Confirmed plan, ticket, and the attempt-1 and attempt-2 findings; process-only chore with no product use case
- Diff against `origin/main` (tracked and untracked), including the excluded KH-113 and KH-114 files
- Skill `.agents/skills/write-jira-ticket/SKILL.md` and its one-level `reference.md`
- Registration in `AGENTS.md` and `.agents/README.md`; documentation path rules
- Re-check of every attempt-1 and attempt-2 finding against the current files
- Sample Historia and Tarea under `evidence/KH-112/samples/`
- Independent `npm test` run and `git diff --check origin/main`
- Ticket location and status, `roadmap/roadmap.md`, local tickets, id remap, Jira keys under `docs/`, secrets

## Findings

- None.

## Attempt-1 findings (verified fixed)

1. `plan-feature` now writes the contract to Jira with `write-jira-ticket`, waits for confirmation of the plan and Jira contract, passes the Jira key to the implementer and synchronizer, and keeps local tickets.
2. `.cursor/rules/development-loop.mdc` now names the Jira work item as the live contract, keeps `docs/use-cases/` as product documentation, and asks the human when acceptance criteria are ambiguous.
3. `.agents/roles.md` lists `write-jira-ticket` under orchestrator ownership and forbids the implementer from inventing ticket scope.
4. `.agents/use-cases.md` states that the Jira work item is the live scope contract and `docs/use-cases/` is product documentation named by use-case name.
5. `develop-feature` reads the Jira key and contract, does not invent scope, and still does not call `write-use-case`.

## Attempt-2 findings (verified fixed)

1. `write-jira-ticket` steps 8 and 9 distinguish new and existing items. For a new item the writer reads the key Jira returns, then finalizes summary `KH-N — title`, label `kh-n`, and the Jira-key description section on the same item. It then verifies those fields before handoff. Step 4 forbids inventing a key beforehand.
2. `write-use-case`, `workflow.md`, `feature-plan.md`, `roadmap/plans/README.md`, and `docs/use-cases/README.md` no longer treat the use-case doc as a scope-approval gate. The implementation gate is the human-confirmed Jira contract and plan. The use-case files remain product documentation.
3. The Jira key is passed to all three roles. `workflow.md` step 7 and `plan-feature` pass the plan path plus the key to the implementer. `develop-feature` step 9 passes the plan path, key, and attempt number to the reviewer. `plan-feature` and `workflow.md` pass the plan path and key to the synchronizer. `review-change` and `templates/review.md` check Jira acceptance criteria. `synchronize` puts the Jira key in the PR title and body and no longer says there is no Jira.
4. `templates/use-case.md` has no `Tickets:` field and no ticket-keyed evidence section. `.agents/use-cases.md` no longer requires a related ticket or ticket IDs. `write-use-case` forbids ticket IDs and Jira keys in product docs.

## Plan acceptance

- The skill exists and covers the Jira contract: site `wijandev.atlassian.net`, project `KH`, types `Epic` / `Historia` / `Tarea`, Jira key as the only ticket id, summary `KH-43 — title`, label `kh-43`, `Blocks` links for `Depends on`, the seven description sections, the Historia user-story form, acceptance-criteria rules, Ready and Done gates, orchestrator ownership, English text, and a stop-and-ask step for ambiguous criteria or definitions. One optional `reference.md` holds the template, samples, and source links.
- The skill is registered in `AGENTS.md` and `.agents/README.md`.
- `AGENTS.md` defines `docs/docs.md`, `docs/features/`, and `docs/use-cases/`, names documentation by feature or use-case name, and forbids Jira keys in `docs/`.
- The `docs/` diff adds no Jira keys. `docs/` still holds older local ids such as `KH-020`. Those ids were already there, and remapping them is out of scope until KH-114.
- Local roadmap tickets were not deleted or remapped, and existing `KH` work items were not rewritten. No review, plan, or evidence paths were moved.
- `roadmap/in-progress/KH-112-write-jira-tickets.md` has `Status: in-progress`. `roadmap/roadmap.md` lists KH-112 under In progress. The ticket stays in `in-progress/`.
- The sample Historia (`KH-50`) and Tarea (`KH-51`) match the `reference.md` template and use only the Jira key.
- The skill stops and asks the human when acceptance criteria are ambiguous (steps 5 and 6, and the "When to ask the human" section).
- No application code, tests, or configuration changed. No `apps/`, `packages/`, or `package.json` entries are in the change set.

## Evidence notes

- `evidence/KH-112/` holds `README.md`, `commands/skill-check.txt`, `commands/npm-test.txt`, `commands/jira-lookup.txt`, and the two sample files. `skill-check.txt` now includes the finalize-key-after-create check, the use-case template check, and the synchronize Jira-key check.
- Independent `npm test` exited 0: 49 files, 995 tests passed, matching the recorded evidence. `git diff --check origin/main` exited 0.
- A search of the evidence folder for secrets found only test file names such as `forgot-password.test.tsx`. No `.dev.vars`, tokens, or browser dumps.
- This is a docs and process chore. There is no UI or server flow to exercise. The samples and the skill check are static proof of the template. They do not prove a live create-then-finalize run. The plan does not require one, and it forbids rewriting live items in this ticket.
- `roadmap/blocked/KH-113-connect-github-jira.md`, `roadmap/blocked/KH-114-jira-ticket-store.md`, `roadmap/plans/KH-113.md`, and `roadmap/plans/KH-114.md` remain untracked. Their last write times (16:53–17:39) are before the implementation work (17:43 onward), and the KH-112 plan was last written at 17:41. They were not treated as this ticket's deliverable, and I found no sign they were edited as part of this ticket. Their mentions in `roadmap/roadmap.md` and `roadmap/blocked/README.md` are permitted.

## Non-blocking notes

- Step 5 of the loop in `AGENTS.md` and `docs/docs.md` still says "Cover new or changed use cases with tests". This reads as a loose reference to behavior documented in product use cases, and it does not conflict with the Jira contract. A later ticket may reword it to "acceptance criteria".
- The Jira-key handoff and the finalize-after-create sequence are specified in the instructions, but nothing has run them end to end. The first real run of `write-jira-ticket` in KH-114 will test them.
