# Cache purge

**Status:** implemented; Hono is unauthenticated; root Start purge uses an admin server function  
**Group:** cache

## Purpose

Manually drop KV entries after admin changes or debugging.

## Code

| Layer | Path |
| --- | --- |
| Router | [`apps/api/src/features/cache/presentation/router.ts`](../../../apps/api/src/features/cache/presentation/router.ts) |
| Use cases | [`purge-all-cache.use-case.ts`](../../../src/server/cache/application/use-cases/purge-all-cache.use-case.ts), [`purge-cache-by-type.use-case.ts`](../../../src/server/cache/application/use-cases/purge-cache-by-type.use-case.ts) |
| Users-only purge | [`purge-users-cache.use-case.ts`](../../../src/server/users/application/use-cases/purge-users-cache.use-case.ts) |
| Web caller | [`apps/web/src/features/users/presentation/pages/users.tsx`](../../../apps/web/src/features/users/presentation/pages/users.tsx) (`POST /cache/purge`); root users page calls `purgeCache` |
| Start server functions | [`src/functions/cache.ts`](../../../src/functions/cache.ts) |
| Tests | [`apps/api/tests/index.test.ts`](../../../apps/api/tests/index.test.ts) |

## Behavior

| Route | Effect |
| --- | --- |
| `POST /cache/purge` | Delete listed keys under `khhub:` (single list page) |
| `POST /cache/purge/:type` | `users`, `tenants`, or `sessions`; invalid type → 400 |
| `POST /users/cache/purge` | Same as type `users` |

Users page purge button hits the global purge, then refreshes the users query. The root page uses the server function; `apps/web` still posts to Hono.

## Gaps

- Unauthenticated Hono routes; root Start functions require admin
- `users` type does not delete `user:{id}` keys
- Large keyspaces may be only partially purged
- Sessions type is mostly irrelevant while Better Auth owns sessions
