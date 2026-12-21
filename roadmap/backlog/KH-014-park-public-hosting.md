# KH-014 — Park public hosting and deploy until the app is stable

- **Status:** backlog
- **Priority:** P1
- **Area:** infra
- **Depends on:** KH-029
- **Process:** [unify-tanstack-start.md](../unify-tanstack-start.md)

## Problem

The local app is not yet a stable, secure version. Public hosting IDs, domains, preview builds, and production deploy would freeze an unfinished system.

## Outcome

This ticket stays parked until the local unified app is stable and secure. Until then:

- Do not configure public hosting, domains, preview builds, or production deploy
- Keep local Wrangler, D1, KV, and R2 usable for development
- Do not add deploy jobs to CI

When the human unparks this ticket, write a new plan for hosting IDs, domains, and the deploy path.

## References

- [docs/stack/infra.md](../../docs/stack/infra.md)
- [KH-029](../done/KH-029-unify-tooling-deploy.md)
