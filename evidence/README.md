# Visual evidence

This folder stores proof that a ticket’s user-visible flow worked. Test **definitions** stay in the test tree. This folder stores the **artifacts**.

```
evidence/
  README.md
  KH-XXX/
    README.md
    screenshots/
      01-main-path.png
      02-failure-or-empty.png
```

## What to keep

- `README.md`: ticket ID, use case IDs, URL under test, date, pass/fail, and a one-line note per screenshot
- Screenshots of the happy path and one important failure or empty state when the use case requires it
- Optional: a Cloudflare Preview URL once Previews exist

## What not to keep in git

- Raw Vitest / Playwright browser artifacts (gitignored)
- Videos and traces, unless a failure needs them on the PR
- Secrets, cookies, or `.dev.vars`

## How evidence is produced

1. Until KH-109: browser capture of the flow against the local app
2. After KH-109: Vitest browser mode on Vite+, using Playwright as the provider, against local or the PR Preview
3. Copy the proving screenshots into `evidence/<ticket-id>/screenshots/`
4. Link the evidence folder from the ticket and the pull request
