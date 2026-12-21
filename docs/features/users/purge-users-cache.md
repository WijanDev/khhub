# Purge users cache

**Status:** implemented; incomplete key coverage; Start purge uses an admin server function  
**Group:** users

## Purpose

Drop cached user list data from KV.

## Code

| Layer | Path |
| --- | --- |
| Server function | [`src/functions/users.ts`](../../../src/functions/users.ts) `purgeUsersCache` |
| Use case | [`src/server/users/application/use-cases/purge-users-cache.use-case.ts`](../../../src/server/users/application/use-cases/purge-users-cache.use-case.ts) |
| KV helper | [`src/server/cache/infrastructure/kv-cache.ts`](../../../src/server/cache/infrastructure/kv-cache.ts) (`purgeByType('users')`) |
| Related UI | Users page actually calls **global** [`purgeCache`](../cache/purge.md), not this function |

## Behavior

- Calls `purgeByType('users')`, which deletes keys with prefix `khhub:users:`
- That matches `users:all` and **misses** `user:{id}` detail keys
- The function requires an admin session

## Gaps

- Prefix mismatch leaves user detail cache in place
- Users page does not call this specific function
