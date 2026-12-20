# Review — KH-107 attempt 1

- **Ticket:** KH-107
- **Plan:** `roadmap/plans/KH-107.md`
- **Reviewer:** new agent for this attempt
- **Result:** fail
- **Date:** 2026-12-20

## Checked

- Plan and confirmed use cases (chore: no product use case)
- Diff vs ticket scope, including untracked files, against `main`
- Acceptance criteria from the KH-107 plan and ticket
- Tests (`evidence/KH-107/commands/npm-test.txt`: 49 files, 995 tests)
- Evidence under `evidence/KH-107/`
- Docs and in-progress roadmap state
- Leftover loop instructions (implementer PR, self-review, `done/` before merge, Composer as orchestrator)
- Secrets

## Findings

- `roadmap/plans/KH-020.md` is outside KH-107 scope. The confirmed plan lists `roadmap/roadmap.md`, KH-107, KH-111 to `done/`, parked KH-014, and Parent/Depends on fields. It does not include planning KH-020, and Start unification implementation (KH-021+) is out of scope. The new file uses the old plan template (`Planner`, no reviewer/synchronizer, no human-confirmation section) and still refers to “the uncommitted KH-111 ticket move”. Expected fix: remove `roadmap/plans/KH-020.md` from this change set. Keep KH-020 as a parent tracker on the ticket if that Parent/Depends on update stays.

- `roadmap/todo/KH-020-unify-tanstack-start.md` adds a `Plan` line pointing at `roadmap/plans/KH-020.md`. That pointer exists only because of the unrelated plan file. Expected fix: drop the `Plan` line from KH-020 in this ticket. Leave Parent/Depends on and the parent-tracker note if those stay.

- `roadmap/backlog/KH-108-playwright-evidence.md` still says “The workflow requires visual evidence.” This file was edited in the KH-107 change set, and the new loop treats evidence as any proof of resolution. Expected fix: restate the KH-108 problem against the broader evidence rule used in `AGENTS.md`, `.agents/workflow.md`, and `evidence/README.md`.

## Evidence notes

- Inspected `evidence/KH-107/README.md`, `evidence/KH-107/commands/npm-test.txt`, and `evidence/KH-107/commands/loop-inventory.txt`.
- `npm test` output shows 49 files and 995 passing tests. No application code is in the diff.
- The loop inventory only checks that selected files exist. It does not show the four-role rules, human confirmation, or leftover-instruction cleanup. Those were checked from the working tree.
- `evidence/KH-107/README.md` says independent review files live under `roadmap/reviews/KH-107/`. That folder did not exist before this review.
- No secrets, `.dev.vars`, debug logs, or raw browser dumps were in the evidence folder.
- What already matches the chore: four roles, human confirmation, implementer never calls `write-use-case`, independent reviewer files, broader evidence, synchronizer waits for merge before `done/`, orchestrator model floor, dependency blocking, parked public hosting, KH-111 recorded `done/`, stale git-flow/roadmap state, KH-107 still `in-progress/`. Live agent docs do not tell the implementer to open the PR, self-review, move tickets to `done/` before merge, or let Composer orchestrate.
