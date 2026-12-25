---
name: capture-evidence
description: Attaches proof that a KH Hub ticket is resolved to the Jira ticket, or to the pull request when that is the review record. Evidence can be tests, command output, API collections, screenshots, or other artifacts. Prefer more proof, and prefer E2E proof. Do not commit evidence to git.
---

# Capture evidence

Copy [`.agents/templates/evidence.md`](../../templates/evidence.md) into the Jira ticket or the pull request. Do not write evidence files into the repository.

Evidence is anything that shows the ticket outcome is true. Use as many kinds as the ticket can support. Prefer end-to-end proof over a single unit assertion or a single screenshot.

## Kinds

- Green automated tests, with the command and result recorded
- `curl` or other HTTP transcripts against the local app
- A Postman or similar collection export and its run result
- Browser screenshots or a recorded user flow
- CLI output for chores that change process, git, or docs
- Review records are validation, not a substitute for ticket evidence

## Steps

1. Collect the strongest available proof for the happy path and one important failure or empty state when the use case requires it.
2. For user-visible work, exercise the flow, do not only capture a still image.
3. After [KH-33](https://wijandev.atlassian.net/browse/KH-33), Vitest browser mode on Vite+ can supply browser proof. Until then, use the available local tools.
4. Attach the proof to the Jira ticket. When the pull request is the review record, attach the proof there.
5. Record the Jira key, use cases, commands or URLs, result, and a note per artifact on that same ticket or pull request.
6. If ordinary Jira tools cannot attach a file, stop and report the exact files and the missing attach path. Do not invent attachments. Do not commit the files to git.
7. Do not commit secrets, session cookies, raw browser dumps, `.dev.vars`, or evidence files.

## Skip

Skip only when the Jira work item says there is nothing observable to prove. That skip itself is recorded on the Jira work item or the pull request.
