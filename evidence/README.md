# Evidence

This folder stores proof that a ticket is resolved. Test **definitions** stay in the test tree. This folder stores the **artifacts**.

```
evidence/
  README.md
  KH-XXX/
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

- `README.md`: ticket ID, use case IDs, commands or URLs, date, pass/fail, and a one-line note per artifact
- Happy path and one important failure or empty state when the use case requires it

## What not to keep in git

- Raw Vitest / Playwright browser artifacts (gitignored)
- Videos and traces, unless a failure needs them on the PR
- Secrets, cookies, or `.dev.vars`

## How evidence is produced

1. Until [KH-33](https://wijandev.atlassian.net/browse/KH-33): local tests, HTTP calls, and browser tools against the local app
2. After KH-33: Vitest browser mode on Vite+, using Playwright as the provider
3. Copy the proving artifacts into `evidence/<jira-key>/`
4. Link the evidence folder from the ticket and the pull request
