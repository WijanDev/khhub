---
name: review-change
description: Independent KH Hub review of one ticket attempt. A reviewer agent that did not implement the change inspects the plan, Jira contract, diff, acceptance criteria, and evidence, then writes a review file. Use when the implementer needs a validation pass.
---

# Review change

This skill is the **reviewer**. The reviewer is never the implementer and never a reviewer from an earlier attempt on this ticket.

Read the confirmed plan, the Jira key, the Jira contract, the diff, the tests, and the evidence folder named for the work. Until ids are remapped, local plan, review, and evidence paths may still use the local ticket id. The handoff identifier is the Jira key. Do not edit application code. Do not fix findings.

## Checklist

- The change matches `roadmap/plans/KH-XXX.md` and the confirmed Jira acceptance criteria
- Ticket scope only; no unrelated files
- Acceptance criteria covered or deferred in a named follow-up ticket
- Tests for new or changed acceptance criteria exist and pass
- Evidence under the ticket evidence folder actually proves the ticket, with stronger E2E proof preferred
- Docs and in-progress roadmap state match the code
- No secrets, `.dev.vars`, debug logs, or raw browser dumps
- Authorization stays on the server boundary
- New server work follows the Start unification path

## Output

Write `roadmap/reviews/KH-XXX/attempt-N.md` from [`.agents/templates/review.md`](../../templates/review.md) until ids are remapped.

- `pass` only when the checklist is clean
- `fail` with each finding, file, and expected fix
- If a finding needs a product decision, say so in the file

Return the result and the review file path to the implementer. Do not start the next attempt.
