# KH-014 — Finish Wrangler IDs, domains, and deploy path

- **Status:** backlog
- **Priority:** P1
- **Area:** infra
- **Depends on:** KH-029 (same Worker)
- **Process:** [unify-tanstack-start.md](../unify-tanstack-start.md)

## Problem

D1/KV IDs are placeholders. Web Wrangler still looks like Pages. API and web are separate Workers/hosts (`api.khhub.app` and `khhub.app`). After unification there is one Start Worker.

## Outcome

- Real Cloudflare resource IDs on the unified Wrangler config
- Documented deploy for `khhub.app` / `www.khhub.app`
- One agreed Start + Cloudflare build output
- PR builds run `wrangler preview` and comment the Preview URL
- Merge to `main` runs `wrangler deploy` to production automatically
- No separate API Worker or `api.` subdomain required for the first-party app

## References

- [docs/stack/infra.md](../../docs/stack/infra.md)
- [KH-029](./KH-029-unify-tooling-deploy.md)
