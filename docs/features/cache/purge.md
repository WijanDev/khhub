# Cache purge

**Status:** implemented; Start purge uses an admin server function  
**Group:** cache

## Purpose

Manually drop KV entries after admin changes or debugging.

## Code

| Layer | Path |
| --- | --- |
| Use cases | [`purge-all-cache.use-case.ts`](../../../src/server/cache/application/use-cases/purge-all-cache.use-case.ts), [`purge-cache-by-type.use-case.ts`](../../../src/server/cache/application/use-cases/purge-cache-by-type.use-case.ts) |
| Users-only purge | [`purge-users-cache.use-case.ts`](../../../src/server/users/application/use-cases/purge-users-cache.use-case.ts) |
| Users page caller | [`src/features/users/presentation/pages/users.tsx`](../../../src/features/users/presentation/pages/users.tsx) calls `purgeCache` |
| Start server functions | [`src/functions/cache.ts`](../../../src/functions/cache.ts) |
| Tests | [`tests/functions/server-functions-users-tenants.test.ts`](../../../tests/functions/server-functions-users-tenants.test.ts) |

## Behavior

| Function | Effect |
| --- | --- |
| `purgeCache` | Delete listed keys under `khhub:` (single list page) |
| `purgeCacheByType` | `users`, `tenants`, or `sessions`; invalid type fails |
| `purgeUsersCache` | Same as type `users` |

Users page purge button hits the global purge, then refreshes the users query.

## Gaps

- Start functions require admin
- `users` type does not delete `user:{id}` keys
- Large keyspaces may be only partially purged
- Sessions type is mostly irrelevant while Better Auth owns sessions
