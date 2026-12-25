# Evidence

This folder currently holds historical ticket proof that has not yet been attached to Jira. Future evidence is attached to the Jira ticket, or to the pull request when that is the review record. Do not commit new evidence files.

```
evidence/
  README.md
  KH-XXX/          historical leftovers until Jira attachment succeeds
    README.md
    tests.md
    commands/
    screenshots/
    http/
```

## What counts as evidence

Anything that shows the outcome is true, for example:

- Green automated tests, with the command and result
- `curl` or other HTTP transcripts
- A Postman or similar collection run
- Browser screenshots or a recorded user flow
- CLI output for process, git, or docs chores

Prefer more proof, and prefer end-to-end proof. A single screenshot is weaker than a flow plus tests.

## What to keep

- Ticket ID, use case IDs, commands or URLs, date, pass/fail, and a one-line note per artifact
- Happy path and one important failure or empty state when the use case requires it

## What not to keep in git

- New ticket evidence
- Raw Vitest / Playwright browser artifacts (gitignored)
- Videos and traces, unless a failure needs them on the PR
- Secrets, cookies, or `.dev.vars`

## How evidence is produced

1. Until [KH-33](https://wijandev.atlassian.net/browse/KH-33): local tests, HTTP calls, and browser tools against the local app
2. After KH-33: Vitest browser mode on Vite+, using Playwright as the provider
3. Attach the proving artifacts to the Jira ticket, or to the pull request when that is the review record
4. Do not copy those artifacts into this folder
