# KH-003 — Fix production auth secret and same-origin cookies

- **Status:** backlog
- **Priority:** P0
- **Area:** auth, infra
- **Lands during:** KH-025, KH-029
- **Process:** [unify-tanstack-start.md](../unify-tanstack-start.md)

## Problem

- `getAuth` falls back to a hardcoded development secret
- Better Auth `trustedOrigins` and CORS exist because web and API are different origins
- Wrangler vars still use `WEB_APP_URL=http://localhost:5173` with `ENVIRONMENT=production`
- Cross-origin cookies between the web app and the API are unfinished

After unification the app is same-origin. CORS between web and API should disappear. Secret handling and production URLs still must be correct.

## Outcome

- Production refuses to start without a strong `AUTH_SECRET`
- Better Auth `baseURL` / trusted origins match the single Start origin (localhost until public hosting is unparked)
- Session cookies are first-party on that origin
- Local `.dev.vars` uses a non-placeholder secret
- `WEB_APP_URL` is the Start origin, not a leftover API/web split

## References

- [`apps/api/src/features/auth/infrastructure/better-auth.ts`](../../apps/api/src/features/auth/infrastructure/better-auth.ts)
- [docs/stack/infra.md](../../docs/stack/infra.md)
- [KH-025](./KH-025-same-origin-better-auth.md)
