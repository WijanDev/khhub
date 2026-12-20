# Review — KH-112 attempt 1

- **Ticket:** KH-112
- **Plan:** `roadmap/plans/KH-112.md`
- **Reviewer:** new agent for this attempt
- **Result:** fail
- **Date:** 2026-12-20

## Checked

- Plan and confirmed use cases (chore: no product use case)
- Diff vs ticket scope, including untracked files, against `origin/main`
- Skill `.agents/skills/write-jira-ticket/SKILL.md` and optional `reference.md`
- Acceptance criteria from the KH-112 plan and ticket
- Tests (`npm test`: 49 files, 995 tests; evidence plus independent re-run)
- Evidence under `evidence/KH-112/`
- Docs and in-progress roadmap state
- Leftover loop instructions that still treat `docs/use-cases/` as the live ticket contract
- Local tickets, id remap, existing Jira work items, Jira keys in `docs/`
- Secrets
- Unrelated KH-113 / KH-114 planning files left in the working tree

## Findings

- `.agents/skills/plan-feature/SKILL.md`: The orchestrator entry skill still writes use cases as the live contract and never calls `write-jira-ticket`. Expected fix: define the contract with the human, write it to Jira with `write-jira-ticket`, wait for confirmation of the plan and Jira contract, and hand later agents the Jira key. Keep local `roadmap/` tickets. Do not remap ids or delete ticket files.
- `.cursor/rules/development-loop.mdc`: The always-applied rule still says to write or update the use case before new behavior and to confirm use cases. Expected fix: align the rule with the confirmed KH-112 contract: the Jira work item is the live contract, `docs/use-cases/` stays product documentation, and the human is asked when acceptance criteria are ambiguous.
- `.agents/roles.md`: The orchestrator owns list is still `plan-feature` and `write-use-case`, and omits `write-jira-ticket`. Expected fix: add `write-jira-ticket` to orchestrator ownership. Keep the implementer forbidden from inventing ticket scope.
- `.agents/use-cases.md`: This file still says use cases are the contract between product behavior, tests, docs, and roadmap tickets. Expected fix: state that the live ticket contract is the Jira work item and that `docs/use-cases/` is product documentation named by use-case name.
- `.agents/skills/develop-feature/SKILL.md`: The implementer is still told to read the confirmed use cases as the behavior contract. Expected fix: the implementer reads the Jira key and Jira contract named for the work, does not invent scope, and still does not call `write-use-case`. Local ticket files may remain until KH-114.

## Evidence notes

- Inspected `roadmap/plans/KH-112.md`, `roadmap/in-progress/KH-112-write-jira-tickets.md`, the working-tree diff, `.agents/skills/write-jira-ticket/SKILL.md`, `.agents/skills/write-jira-ticket/reference.md`, `AGENTS.md`, `.agents/README.md`, `.agents/workflow.md`, `.agents/practices.md`, `docs/docs.md`, `roadmap/roadmap.md`, and `evidence/KH-112/`.
- The new skill exists, is registered in `AGENTS.md` and `.agents/README.md`, uses one optional reference file, and stops to ask the human when acceptance criteria or definitions are ambiguous.
- `AGENTS.md` names `docs/docs.md`, `docs/features/`, and `docs/use-cases/`. Feature and use-case files stay named by feature or use-case name. This change did not put Jira keys such as `KH-43` into `docs/`. Existing `docs/` files still mention local roadmap ids such as `KH-020`; those ids were already there.
- Sample Historia `evidence/KH-112/samples/historia.md` and sample Tarea `evidence/KH-112/samples/tarea.md` match the template and use only the Jira key (`KH-50`, `KH-51`).
- Local roadmap tickets were not deleted. Existing ids were not remapped. Live Jira `KH` work items still use the old short descriptions and roadmap ids in summaries and labels; rewriting those items stays out of scope for KH-114. `KH-43` is `En curso`.
- Ticket `roadmap/in-progress/KH-112-write-jira-tickets.md` has `Status: in-progress`. `roadmap/roadmap.md` lists KH-112 under In progress. The ticket stays in `in-progress/`.
- Independent `npm test` re-run: 49 files, 995 tests passed. No application code is in the change set.
- `roadmap/blocked/KH-113-connect-github-jira.md`, `roadmap/blocked/KH-114-jira-ticket-store.md`, `roadmap/plans/KH-113.md`, and `roadmap/plans/KH-114.md` remain untracked. Their last write times are before the KH-112 skill files. They were not treated as this ticket's deliverable and were not required to be deleted. `roadmap/roadmap.md` and `roadmap/blocked/README.md` may mention KH-113 and KH-114 while those local tickets remain in the working tree.
- No secrets, `.dev.vars`, debug logs, or raw browser dumps were in the evidence folder.
- No product decision is required for these findings. The confirmed plan already locks the Jira work item as the live contract.
