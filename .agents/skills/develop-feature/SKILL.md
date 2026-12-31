---
name: develop-feature
description: Implementer loop for a confirmed KH Hub plan. Uses TDD, code, docs, evidence, and review. Launches a new reviewer for every review attempt. Does not write use cases, open the PR, merge, or create a local ticket file.
---

# Develop feature

This skill is the **implementer** loop. The orchestrator starts at [plan-feature](../plan-feature/SKILL.md). The implementer is a separate agent and starts by loading the Jira work item and the confirmed plan from the orchestrator handoff.

Read [`.agents/roles.md`](../../roles.md). Implementation means tests, code, documentation, and evidence. It does not mean rewriting scope or creating a local ticket file.

A green Sonar quality gate is not enough. The change must have 0 Sonar issues and at least 80% code coverage.

If CI fails, or Sonar has any issue, or coverage is under 80%, the implementer keeps iterating.

## Steps

1. Load the confirmed plan from the orchestrator handoff. If that plan is missing, stop and return the gap to the orchestrator. Do not look for a plan file in git.
2. Load the Jira work item by key. If Jira cannot be read, stop and return that gap. Do not reconstruct the contract from memory and do not create a local ticket file.
3. Read [`AGENTS.md`](../../../AGENTS.md) and the related docs.
4. Open `feat/KH-<jira-key>-slug` from `main` if it is not already open. Put the unpadded Jira key on the branch and on every commit message. When implementation starts, transition the work item to En curso if it is still Por hacer. Do not mark it Finalizado.
5. **Do not call `write-use-case`.** Do not invent ticket scope. If the confirmed Jira contract or plan cannot be implemented as written, stop and return the gap to the orchestrator.
6. Follow the confirmed plan. If current code, docs, or library guidance differ from that plan, stop and return the difference. Do not choose a new approach.
7. Use TDD:
   - Write or update failing tests for every acceptance criterion in the confirmed Jira contract
   - Run them and confirm they fail for the missing behavior
   - Implement the smallest code that makes those tests pass
   - Run the relevant Vitest suite
8. Put evidence on the pull request linked to the Jira ticket with [capture-evidence](../capture-evidence/SKILL.md). Prefer more proof, and prefer E2E proof when the ticket can show it. If that pull request does not exist yet, keep the proof in the handoff. Do not commit evidence to git.
9. Update implicated docs with [sync-docs-roadmap](../sync-docs-roadmap/SKILL.md). Do not move a local ticket and do not mark the Jira issue Finalizado.
10. Launch a **new** `generalPurpose` reviewer with [review-change](../review-change/SKILL.md). Pass the confirmed plan, the Jira key, and the attempt number. Do not review the change yourself.
11. Read the review result returned by the reviewer. If the pull request already exists, also read the review recorded there. If the result is `fail`, fix the findings, refresh tests and evidence, and launch a **different** reviewer for attempt N+1. Never reuse a reviewer agent.
12. Repeat until a reviewer records `pass`, or stop if a finding needs a product decision.
13. Return the implementation result and the last review to the orchestrator. Do not open the pull request.

## Helpers

- Use one `explore` agent when locating code would otherwise take a wide search
- Do not start a second implementer
- Launch Bugbot or a security review only when the user asks
- One reviewer agent per attempt; never resume a previous reviewer for a new attempt

## Stop conditions

- Missing confirmed plan → stop and report the gap to the orchestrator
- Jira cannot be read → stop. Do not invent local ticket state
- Jira contract or plan cannot be implemented as confirmed → return to the orchestrator
- Practices or library docs differ from the plan → report the difference; do not assume
- Tests fail or the last review is `fail` → stay on the branch and report the gap
- User asked for docs only → do not change application code; still update docs and evidence of that chore
