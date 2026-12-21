# Cache stack

## Tool

Cloudflare KV, Worker binding `CACHE`. Namespace id in [`apps/api/wrangler.json`](../../apps/api/wrangler.json) is still the placeholder `YOUR_KV_NAMESPACE_ID`.

Implementation: [`src/server/cache/infrastructure/kv-cache.ts`](../../src/server/cache/infrastructure/kv-cache.ts).

## How it is mounted

`createCacheManager(env.CACHE)` prefixes every key with `khhub:`. Values are JSON. Default TTL is 300 seconds.

Users and tenants use cases inject `CacheManager` and use cache-aside (`getOrSet`) for list and detail reads. Writes delete the affected keys.

HTTP purge endpoints: [`apps/api/src/features/cache/presentation/router.ts`](../../apps/api/src/features/cache/presentation/router.ts). The root Start app purges through admin server functions and binds a separate local KV `CACHE` namespace.

## Operations

| Method | Behavior |
| --- | --- |
| `get` / `set` / `delete` | Single key |
| `getOrSet` | Return cached value or fetch, store, return |
| `deleteByPrefix` | `kv.list({ prefix })` once, then delete — **no cursor pagination** |
| `invalidateTenant` / `invalidateUser` | Targeted key deletes |
| `purgeAll` | List prefix `khhub:` once and delete |
| `purgeByType` | Prefix `users:`, `tenants:`, or `session:` |

## Keys and TTLs

| Builder | Key | Written by app? |
| --- | --- | --- |
| `allUsers` | `users:all` | Yes, TTL 900s |
| `user(id)` | `user:{id}` | Yes, TTL 300s |
| `allTenants` | `tenants:all` | Yes, TTL 900s |
| `tenant(id)` | `tenant:{id}` | Yes, TTL 300s |
| `tenantConnections(id)` | `tenant:{id}:connections` | Yes, TTL 3600s (includes connection strings) |
| `tenantBySlug` | `tenant:slug:{slug}` | Deleted on tenant update; never written |
| `userTenants` | `user:{id}:tenants` | Defined, unused |
| `userSession` | `session:{tokenHash}` | Defined, unused (Better Auth owns sessions) |
| `tenantUsers` | `tenant:{id}:users` | Deleted on membership change; never written |

TTL presets: 60 / 300 / 900 / 3600 / 86400 / 604800 seconds.

## Known limitation

User detail keys are `user:{id}` (singular). `purgeByType('users')` deletes prefix `users:`, so it clears `users:all` and **leaves** `user:{id}` entries. `invalidateUser` is the path that deletes the singular keys.

See [../features/cache/read-through.md](../features/cache/read-through.md) and [../features/cache/purge.md](../features/cache/purge.md).
