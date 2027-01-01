---
name: review-change
description: Independent KH Hub review of one ticket attempt. A reviewer agent that did not implement the change inspects the plan, Linear contract, diff, acceptance criteria, and evidence, then records the result on the pull request. Use when the implementer needs a validation pass.
---

# Review change

This skill is the **reviewer**. The reviewer is never the implementer and never a reviewer from an earlier attempt on this ticket.

Load the Linear issue by key. If Linear cannot be read, stop. Do not invent a local ticket. Read the confirmed plan, the diff, the tests, and the evidence on the pull request linked to the Linear issue. If that pull request does not exist yet, read the evidence in the handoff. Do not edit application code. Do not fix findings. Do not commit a review file to git.

When CI on the pull request head has already passed, the independent reviewer does not rerun the full test suite or the build. The reviewer checks the diff, the ticket, and that CI and the Sonar quality gate passed. If CI is red, the pull request is not accepted.

A green Sonar quality gate is not enough. The change must have 0 Sonar issues and at least 80% code coverage.

The reviewer reviews nothing until CI has passed, Sonar has 0 issues, and coverage is at least 80%.

## Checklist

- The change matches the confirmed plan and the confirmed Linear acceptance criteria
- Ticket scope only; no unrelated files
- Acceptance criteria covered or deferred in a named follow-up Linear issue
- Tests for new or changed acceptance criteria exist and pass
- Evidence on the pull request linked to the Linear issue, or in the handoff until that pull request exists, actually proves the ticket, with stronger E2E proof preferred
- Docs match the code
- No local ticket file was added
- No evidence, plan, or review file was committed to git
- No secrets, `.dev.vars`, debug logs, or raw browser dumps
- Authorization stays on the server boundary
- New server work stays on the Start server boundary

## Output

Return the review to the implementer from [`.agents/templates/review.md`](../../templates/review.md). After the pull request exists, record that same review on the pull request. Until then, keep the review in the handoff. Do not commit it to git.

- `pass` only when the checklist is clean
- `fail` with each finding, file, and expected fix
- If a finding needs a product decision, say so in the review

Return the result to the implementer. Do not start the next attempt.
