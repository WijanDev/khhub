# Cache stack

## Tool

Cloudflare KV, Worker binding `CACHE`. Local namespace id in [`wrangler.jsonc`](../../wrangler.jsonc) is `local-khhub-start-cache`.

Implementation: [`src/server/cache/infrastructure/kv-cache.ts`](../../src/server/cache/infrastructure/kv-cache.ts).

## How it is mounted

`createCacheManager(env.CACHE)` prefixes every key with `khhub:`. Values are JSON. Default TTL is 300 seconds.

Users and tenants use cases inject `CacheManager` and use cache-aside (`getOrSet`) for list and detail reads. Writes delete the affected keys.

The Start app purges through admin server functions in [`src/functions/cache.ts`](../../src/functions/cache.ts).

## Operations

| Method | Behavior |
| --- | --- |
| `get` / `set` / `delete` | Single key |
| `getOrSet` | Return cached value or fetch, store, return |
| `deleteByPrefix` | Follow `kv.list({ prefix, cursor })` until `list_complete`, then delete |
| `invalidateTenant` / `invalidateUser` | Targeted key deletes |
| `purgeAll` | List prefix `khhub:` through every cursor page and delete |
| `purgeByType` | `users` deletes `users:` and `user:`; `tenants` deletes `tenants:` and `tenant:`; `sessions` deletes `session:` |

## Keys and TTLs

| Builder | Key | Written by app? |
| --- | --- | --- |
| `allUsers` | `users:all` | Yes, TTL 900s |
| `user(id)` | `user:{id}` | Yes, TTL 300s |
| `allTenants` | `tenants:all` | Yes, TTL 900s |
| `tenant(id)` | `tenant:{id}` | Yes, TTL 300s |
| `tenantConnections(id)` | `tenant:{id}:connections` | Yes, TTL 3600s (omits `connectionString`) |
| `tenantBySlug` | `tenant:slug:{slug}` | Deleted on tenant update; never written |
| `userTenants` | `user:{id}:tenants` | Defined, unused |
| `userSession` | `session:{tokenHash}` | Defined, unused (Better Auth owns sessions) |
| `tenantUsers` | `tenant:{id}:users` | Deleted on membership change; never written |

TTL presets: 60 / 300 / 900 / 3600 / 86400 / 604800 seconds.

## Purge coverage

`purgeByType('users')` deletes `users:all` and `user:{id}`. `purgeByType('tenants')` deletes `tenants:all`, `tenant:{id}`, and `tenant:{id}:connections`. `deleteByPrefix` and `purgeAll` follow the KV list cursor so a large keyspace is fully purged. `invalidateUser` still deletes one user's keys.

See [../features/cache/read-through.md](../features/cache/read-through.md) and [../features/cache/purge.md](../features/cache/purge.md).
