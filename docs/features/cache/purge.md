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
| Tests | [`tests/server/cache/kv-cache.test.ts`](../../../tests/server/cache/kv-cache.test.ts), [`tests/functions/server-functions-users-tenants.test.ts`](../../../tests/functions/server-functions-users-tenants.test.ts) |

## Behavior

| Function | Effect |
| --- | --- |
| `purgeCache` | Delete every key under `khhub:`, following KV list pagination |
| `purgeCacheByType` | `users`, `tenants`, or `sessions`; invalid type fails |
| `purgeUsersCache` | Same as type `users` |

`users` purge deletes `khhub:users:all` and `khhub:user:{id}`. `tenants` purge deletes `khhub:tenants:all`, `khhub:tenant:{id}`, and `khhub:tenant:{id}:connections`. Prefix deletes and the global purge follow the KV list cursor until `list_complete` is true.

Users page purge button hits the global purge, then refreshes the users query.

Start purge functions require an admin session and reject banned users.

## Gaps

- Sessions type is unused while Better Auth owns sessions
- Users page calls global `purgeCache`
