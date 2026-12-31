# Purge users cache

**Status:** implemented; Start purge uses an admin server function  
**Group:** users

## Purpose

Drop cached user list and detail data from KV.

## Code

| Layer | Path |
| --- | --- |
| Server function | [`src/functions/users.ts`](../../../src/functions/users.ts) `purgeUsersCache` |
| Use case | [`src/server/users/application/use-cases/purge-users-cache.use-case.ts`](../../../src/server/users/application/use-cases/purge-users-cache.use-case.ts) |
| KV helper | [`src/server/cache/infrastructure/kv-cache.ts`](../../../src/server/cache/infrastructure/kv-cache.ts) (`purgeByType('users')`) |
| Related UI | Users page actually calls **global** [`purgeCache`](../cache/purge.md), not this function |

## Behavior

- Calls `purgeByType('users')`, which deletes keys with prefixes `khhub:users:` and `khhub:user:`
- That covers `users:all` and `user:{id}` detail keys
- Prefix deletes follow KV list pagination
- The function requires an admin session

## Gaps

- Users page does not call this specific function
