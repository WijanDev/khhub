# Read-through cache

**Status:** implemented for users and tenants  
**Group:** cache

## Purpose

Avoid repeat D1 reads for user and tenant lists/details.

## Code

| Layer | Path |
| --- | --- |
| KV manager | [`src/server/cache/infrastructure/kv-cache.ts`](../../../src/server/cache/infrastructure/kv-cache.ts) |
| Example use case | [`get-all-users.use-case.ts`](../../../src/server/users/application/use-cases/get-all-users.use-case.ts) |
| Users factory | [`users-use-cases.ts`](../../../src/server/users/users-use-cases.ts) |
| Tenants factory | [`tenants-use-cases.ts`](../../../src/server/tenants/tenants-use-cases.ts) |
| Tests | [`tests/server/cache/kv-cache.test.ts`](../../../tests/server/cache/kv-cache.test.ts) |

## Behavior

- Cache-aside via `getOrSet`
- Prefix `khhub:`
- List TTL 900s; detail TTL 300s; tenant connections 3600s
- Writes delete the related keys

## Gaps

- Caches global lists, not per-user authorized views
- Tenant and connection cache entries omit `connectionString`
- Start reads use the same cache through server functions and the local KV binding
- Some declared keys are never written (`tenantBySlug`, `userTenants`, `tenantUsers`, `userSession`)
- `deleteByPrefix` follows KV list pagination until every matching key is deleted
