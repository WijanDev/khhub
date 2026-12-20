---
name: capture-evidence
description: Captures visual browser evidence for a KH Hub ticket and stores it under evidence/<ticket-id>/. Use when a change is user-visible, when verifying a use case in the UI, or when the workflow asks for screenshots or browser-mode proof.
---

# Capture evidence

Read [`evidence/README.md`](../../../evidence/README.md) and copy [`.agents/templates/evidence.md`](../../templates/evidence.md).

## Steps

1. Create `evidence/<ticket-id>/screenshots/`.
2. Run the user-visible flow in a real browser against the local app, or against the Cloudflare Preview URL when that exists.
3. After [KH-109](../../../roadmap/backlog/KH-109-migrate-vite-plus.md), use Vitest browser mode on Vite+. That mode drives Playwright as the provider. Until then, use the available browser tools.
4. Save screenshots of the happy path and one important failure or empty state when the use case requires it.
5. Write `evidence/<ticket-id>/README.md` with ticket, use cases, URL, result, and screenshot notes.
6. Do not commit raw browser artifacts, secrets, or session cookies.

## Skip

Docs-only chores skip evidence. Record that skip in the ticket notes.
