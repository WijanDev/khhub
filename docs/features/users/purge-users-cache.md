# Purge users cache

**Status:** implemented; incomplete key coverage  
**Group:** users

## Purpose

Drop cached user list data from KV.

## Code

| Layer | Path |
| --- | --- |
| API route | [`apps/api/src/features/users/presentation/router.ts`](../../../apps/api/src/features/users/presentation/router.ts) `POST /users/cache/purge` |
| Use case | [`apps/api/src/features/users/application/use-cases/purge-users-cache.use-case.ts`](../../../apps/api/src/features/users/application/use-cases/purge-users-cache.use-case.ts) |
| KV helper | [`apps/api/src/features/cache/infrastructure/kv-cache.ts`](../../../apps/api/src/features/cache/infrastructure/kv-cache.ts) (`purgeByType('users')`) |
| Related UI | Users page actually calls **global** [`POST /cache/purge`](../cache/purge.md), not this endpoint |

## Behavior

- Calls `purgeByType('users')`, which deletes keys with prefix `khhub:users:`
- That matches `users:all` and **misses** `user:{id}` detail keys

## Gaps

- Route is registered after `GET /:id`
- Unauthenticated
- Prefix mismatch leaves user detail cache in place
- Web users page does not call this specific endpoint
