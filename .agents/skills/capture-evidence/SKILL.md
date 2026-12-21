---
name: capture-evidence
description: Stores proof that a KH Hub ticket is resolved under evidence/<jira-key>/. Evidence can be tests, command output, API collections, screenshots, or other artifacts. Prefer more proof, and prefer E2E proof.
---

# Capture evidence

Read [`evidence/README.md`](../../../evidence/README.md) and copy [`.agents/templates/evidence.md`](../../templates/evidence.md).

Evidence is anything that shows the ticket outcome is true. Use as many kinds as the ticket can support. Prefer end-to-end proof over a single unit assertion or a single screenshot.

## Kinds

- Green automated tests, with the command and result recorded
- `curl` or other HTTP transcripts against the local app
- A Postman or similar collection export and its run result
- Browser screenshots or a recorded user flow
- CLI output for chores that change process, git, or docs
- Review files are validation, not a substitute for ticket evidence

## Steps

1. Create `evidence/<jira-key>/`.
2. Collect the strongest available proof for the happy path and one important failure or empty state when the use case requires it.
3. For user-visible work, exercise the flow, do not only capture a still image.
4. After [KH-33](https://wijandev.atlassian.net/browse/KH-33), Vitest browser mode on Vite+ can supply browser proof. Until then, use the available local tools.
5. Write `evidence/<jira-key>/README.md` with the Jira key, use cases, commands or URLs, result, and a note per artifact.
6. Do not commit secrets, session cookies, raw browser dumps, or `.dev.vars`.

## Skip

Skip only when the Jira work item says there is nothing observable to prove. That skip itself is recorded on the Jira work item and in `evidence/<jira-key>/README.md`.
