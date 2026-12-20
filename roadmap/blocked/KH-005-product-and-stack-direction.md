# KH-005 — Confirm congregation product scope

- **Status:** blocked
- **Priority:** P1
- **Area:** product
- **Blocked on:** explicit product confirmation

## Decided

The implementation stack is the current TypeScript app, unified as **one TanStack Start app** at the repo root. See [unify-tanstack-start.md](../unify-tanstack-start.md). Public hosting stays parked until that app is stable and secure.

The Go + Gin + Hetzner plan is not the active direction. The separate Hono API is also not the target shape.

## Still open

1. Confirm KH Hub is a congregation manager, not a generic SaaS tenant admin
2. Confirm hosting and data-residency expectations for congregation personal data

## Outcome

A short decision record in `docs/` and an updated README. Unblocks KH-006 and KH-017. Does **not** block KH-020–KH-030.
