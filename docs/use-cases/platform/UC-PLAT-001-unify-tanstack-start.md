# UC-PLAT-001 — Use one same-origin TanStack Start app

- **Status:** draft
- **Area:** platform
- **Tickets:** KH-020 through KH-030
- **Feature docs:** [roadmap/unify-tanstack-start.md](../../../roadmap/unify-tanstack-start.md)

## Actor and goal

A developer or signed-in user works against one origin and one Worker. UI data loads through server functions. Hono is gone.

## Preconditions

- Unification tickets are executed in order

## Main flow

1. Root Start app serves UI and server work
2. Better Auth runs as a same-origin server route
3. Users, tenants, and cache use authenticated server functions
4. Storage uses authenticated server routes
5. Old `apps/` and `packages/` trees are removed

## Failure flows

- Anonymous private server function → unauthorized
- Missing `AUTH_SECRET` in production → refuse to start

## Authorization

- Same rules as UC-AUTH-005 and UC-USER-001, enforced on the Start server boundary

## Acceptance tests

- [x] Sign-in works on the unified origin as a same-origin Better Auth server route. This use case is not implemented as a whole.
- [x] Users and tenants load through server functions on the root Start app.
- [x] Anonymous private calls fail on those Start server functions.
- [x] Storage upload, download, list, info, delete, and avatars have an authenticated Start server-route path. This use case is not implemented as a whole.
- [x] The root Start app no longer uses the Hono client. Home status loads through a public Start server function. This use case is not implemented as a whole.

- [x] No remaining Hono imports. Local tooling is unified and the old tree is gone. This use case is not implemented as a whole while the KH-030 docs rewrite remains.

## Code references

- Target layout in [`roadmap/unify-tanstack-start.md`](../../../roadmap/unify-tanstack-start.md)

## Test references

- Tests live under `tests/`. The repo is one local Start app, shared schemas live under root `src/shared`, the server domain lives under root `src/server`, the current product URLs exist as root file routes, Better Auth runs as a same-origin server route, users, tenants, and cache purge have an authenticated Start server-function path, storage has an authenticated Start server-route path, and no remaining source file imports Hono. This use case is not implemented as a whole while the KH-030 docs rewrite remains.
