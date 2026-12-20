---
name: review-change
description: Independent KH Hub review of one ticket attempt. A reviewer agent that did not implement the change inspects the plan, diff, acceptance criteria, and evidence, then writes a review file. Use when the implementer needs a validation pass.
---

# Review change

This skill is the **reviewer**. The reviewer is never the implementer and never a reviewer from an earlier attempt on this ticket.

Read the confirmed plan, the use cases, the diff, the tests, and `evidence/KH-XXX/`. Do not edit application code. Do not fix findings.

## Checklist

- The change matches `roadmap/plans/KH-XXX.md` and the confirmed use cases
- Ticket scope only; no unrelated files
- Acceptance criteria covered or deferred in a named follow-up ticket
- Tests for new or changed use cases exist and pass
- Evidence under `evidence/KH-XXX/` actually proves the ticket, with stronger E2E proof preferred
- Docs and in-progress roadmap state match the code
- No secrets, `.dev.vars`, debug logs, or raw browser dumps
- Authorization stays on the server boundary
- New server work follows the Start unification path

## Output

Write `roadmap/reviews/KH-XXX/attempt-N.md` from [`.agents/templates/review.md`](../../templates/review.md).

- `pass` only when the checklist is clean
- `fail` with each finding, file, and expected fix
- If a finding needs a product decision, say so in the file

Return the result and the review file path to the implementer. Do not start the next attempt.
