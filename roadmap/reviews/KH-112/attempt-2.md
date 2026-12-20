# Review — KH-112 attempt 2

- **Ticket:** KH-112
- **Plan:** `roadmap/plans/KH-112.md`
- **Reviewer:** new agent for this attempt
- **Result:** fail
- **Date:** 2026-12-20

## Checked

- Confirmed plan and attempt-1 findings; process-only chore with no product use case
- Tracked and untracked changes against `origin/main`, including the excluded KH-113 and KH-114 files
- Jira writing skill, one-level reference, project metadata, acceptance criteria, and both sample work items
- Independent `npm test` run and evidence under `evidence/KH-112/`
- Documentation paths, in-progress roadmap state, Jira handoffs, and secrets

## Findings

1. **New-ticket creation does not finish writing the key into the description.** `.agents/skills/write-jira-ticket/SKILL.md` requires the Jira key in the description, but its numbered steps draft the description before creation and only instruct the writer to set the summary and label after creation. Jira assigns the key in the create response, so a literal run can leave the description without its required key. **Expected fix:** Distinguish new and existing items. For a new item, use the key returned by Jira to finalize the summary, label, and Jira-key section on that same item before handoff; for an existing item, use its known key. Verify the resulting fields without creating or rewriting live samples as part of this chore.
2. **Some active instructions still make the use-case document part of the scope approval gate.** `.agents/skills/write-use-case/SKILL.md` calls the document a scope contract and forbids handoff until it has been confirmed. `.agents/workflow.md` still tells the implementer to follow the confirmed use case for scope. `.agents/templates/feature-plan.md` and `roadmap/plans/README.md` still ask for use-case confirmation; `docs/use-cases/README.md` still describes the catalog as behavior contracts and makes catalog registration an implementation gate. **Expected fix:** Make the human-confirmed Jira work item and plan the implementation gate in those instructions. Keep the catalog and use-case files as product documentation for required behavior and test status, not a second scope contract.
3. **The Jira key does not make it through all role handoffs.** `.agents/workflow.md` passes only the plan path in its implementer launch step; `.agents/skills/develop-feature/SKILL.md` passes only the path and attempt number to reviewers; `.agents/skills/plan-feature/SKILL.md` does not specify the key in the synchronizer launch. `.agents/skills/review-change/SKILL.md` and `.agents/templates/review.md` still check confirmed use cases without requiring the Jira contract, and `.agents/skills/synchronize/SKILL.md` says there is no Jira and reads only local artifacts. **Expected fix:** Pass the Jira key explicitly to the implementer, reviewer, and synchronizer alongside the applicable local artifact paths. Have the reviewer verify Jira acceptance criteria and have the synchronizer use the Jira key for the PR, while keeping local roadmap state and the existing post-merge rules.
4. **The use-case writing path still prompts agents to put ticket identifiers into product docs.** `.agents/templates/use-case.md` has a mandatory `Tickets: KH-XXX` field and a ticket-keyed evidence path; `.agents/use-cases.md` still requires a related ticket, and `.agents/skills/write-use-case/SKILL.md` tells the writer to link the roadmap ticket. Following those instructions with the Jira key as the only ticket ID would put it under `docs/`. **Expected fix:** Remove ticket-keyed fields and links from the instructions and template used to write product docs; link from the Jira work item to named product docs instead. Do not rewrite existing docs or remap local IDs as part of this fix.

No product decision is needed for these findings; the confirmed plan already specifies the live contract, handoff identifier, and documentation rules.

## Evidence notes

- The six files called out for attempt 2 now state that Jira owns the live contract, `docs/use-cases/` is product documentation, and the orchestrator owns `write-jira-ticket`. The implementer now reads the Jira contract and may not invent scope or call `write-use-case`. The conflicting paths above remain.
- The skill is registered in `AGENTS.md` and `.agents/README.md`, with one reference file. It specifies the site, project, work types, English text, key/summary/label format, dependency direction, Ready and Done gates, and an explicit stop-and-ask step for ambiguous criteria or definitions. Live Jira link metadata and the current operation schema agree with its `Blocks` direction.
- The Historia and Tarea fixtures match the reference template and identify their own work items only by their Jira keys. The fixtures are static evidence, not proof of the create-then-finalize sequence.
- `AGENTS.md` names `docs/docs.md`, `docs/features/`, and `docs/use-cases/` and specifies feature/use-case naming. The `docs/` diff adds no Jira keys. No app code or tests changed, and there is no server or UI behavior to verify.
- Independent `npm test` exited 0: 49 files, 995 tests passed. `git diff --check origin/main` also passed. No secrets, `.dev.vars`, or raw browser dumps found in the change or evidence.
- KH-107 is in `done/`. KH-112 is in `roadmap/in-progress/`, has `Status: in-progress`, and is indexed there. No tracked roadmap tickets were deleted or remapped. Read-only Jira checks showed [KH-43](https://wijandev.atlassian.net/browse/KH-43) in `En curso`, with existing items still using their prior summaries and labels. No Jira writes were made during review.
- The four KH-113/KH-114 files remain untracked and unstaged, with write times preceding the implementation files. No evidence they were changed by this ticket. Their permitted references in the roadmap indexes are not findings.
