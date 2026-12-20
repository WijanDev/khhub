# KH-006 — Choose central D1 vs per-tenant databases

- **Status:** blocked
- **Priority:** P1
- **Area:** architecture
- **Blocked on:** KH-005 (congregation product confirmation)

## Problem

The schema stores `tenant_connections` for external databases, but the live app only CRUDs metadata. `TenantDbManager` does not open clients. Congregation data has no home.

The Start unification does not choose this model. Server functions can sit on either design.

## Options

1. Keep all congregation data in the central D1, scoped by `tenant_id`
2. Finish per-tenant databases as originally sketched
3. Hybrid: control plane on D1, congregation records elsewhere

## Outcome

An architecture decision in [docs/architecture/multi-tenancy.md](../../docs/architecture/multi-tenancy.md) and a follow-up implementation ticket.
