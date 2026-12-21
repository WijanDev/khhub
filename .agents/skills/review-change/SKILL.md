---
name: review-change
description: Independent KH Hub review of one ticket attempt. A reviewer agent that did not implement the change inspects the plan, Jira contract, diff, acceptance criteria, and evidence, then writes a review file. Use when the implementer needs a validation pass.
---

# Review change

This skill is the **reviewer**. The reviewer is never the implementer and never a reviewer from an earlier attempt on this ticket.

Load the Jira work item by key. If Jira cannot be read, stop. Do not invent a local ticket. Read the confirmed plan, the diff, the tests, and the evidence folder named for the Jira key. Do not edit application code. Do not fix findings.

## Checklist

- The change matches `roadmap/plans/<jira-key>.md` and the confirmed Jira acceptance criteria
- Ticket scope only; no unrelated files
- Acceptance criteria covered or deferred in a named follow-up Jira issue
- Tests for new or changed acceptance criteria exist and pass
- Evidence under `evidence/<jira-key>/` actually proves the ticket, with stronger E2E proof preferred
- Docs match the code
- No local ticket file was added
- No secrets, `.dev.vars`, debug logs, or raw browser dumps
- Authorization stays on the server boundary
- New server work stays on the Start server boundary

## Output

Write `roadmap/reviews/<jira-key>/attempt-N.md` from [`.agents/templates/review.md`](../../templates/review.md).

- `pass` only when the checklist is clean
- `fail` with each finding, file, and expected fix
- If a finding needs a product decision, say so in the file

Return the result and the review file path to the implementer. Do not start the next attempt.
