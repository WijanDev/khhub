---
name: review-change
description: Recursively reviews a KH Hub ticket change set and sends the agent back to fix findings until the review is clean. Use before commit, after implementation, or when the workflow asks to review the working tree.
---

# Review change

Review the full working tree for the current ticket. Do not commit while findings remain.

## Checklist

- Ticket scope only; no unrelated files
- Use case acceptance criteria covered or deferred in a new ticket
- Tests for new or changed use cases exist and pass
- Visual evidence exists for user-visible work
- Docs and roadmap match the code
- No secrets, `.dev.vars`, debug logs, or raw Playwright dumps
- Authorization stays on the server boundary
- New server work follows the Start unification path

## Loop

1. Inspect the diff and the evidence folder
2. If a finding appears, fix it
3. Re-run affected tests and refresh evidence when the UI changed
4. Review again
5. Stop only when the checklist is clean

If a finding needs a product decision, move the ticket to `roadmap/blocked/` and stop.
