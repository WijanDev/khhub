---
name: capture-evidence
description: Puts proof that a KH Hub ticket is resolved on the pull request linked to the Linear issue. Evidence can be tests, command output, API collections, screenshots, or other artifacts. Prefer more proof, and prefer E2E proof. Do not commit evidence to git.
---

# Capture evidence

Copy [`.agents/templates/evidence.md`](../../templates/evidence.md) onto the pull request linked to the Linear issue. Do not write evidence files into the repository. Do not attach evidence to Linear.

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
3. Vitest browser mode on Vite+ supplies browser proof. Specs live in `tests/browser/` and run with `npm test` against the local app. Put proving screenshots on the pull request. Do not commit them.
4. Put the proof on the pull request linked to the Linear issue.
5. If that pull request does not exist yet, keep the proof in the handoff and post it on the pull request as soon as it is linked.
6. Record the Linear key, use cases, commands or URLs, result, and a note per artifact on that pull request.
7. If the proof cannot be posted on the pull request, stop and report the exact files and the missing post path. Do not invent attachments. Do not commit the files to git.
8. Do not commit secrets, session cookies, raw browser dumps, `.dev.vars`, or evidence files.

## Skip

Skip only when the Linear issue says there is nothing observable to prove. That skip itself is recorded on the pull request linked to the Linear issue.
