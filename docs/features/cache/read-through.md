# Read-through cache

**Status:** implemented for users and tenants  
**Group:** cache

## Purpose

Avoid repeat D1 reads for user and tenant lists/details.

## Code

| Layer | Path |
| --- | --- |
| KV manager | [`apps/api/src/features/cache/infrastructure/kv-cache.ts`](../../../apps/api/src/features/cache/infrastructure/kv-cache.ts) |
| Example use case | [`get-all-users.use-case.ts`](../../../apps/api/src/features/users/application/use-cases/get-all-users.use-case.ts) |
| Users factory | [`users-use-cases.ts`](../../../apps/api/src/features/users/application/use-cases/users-use-cases.ts) |
| Tenants factory | [`tenants-use-cases.ts`](../../../apps/api/src/features/tenants/application/use-cases/tenants-use-cases.ts) |
| Tests | [`apps/api/tests/features/cache/infrastructure/kv-cache.test.ts`](../../../apps/api/tests/features/cache/infrastructure/kv-cache.test.ts) |

## Behavior

- Cache-aside via `getOrSet`
- Prefix `khhub:`
- List TTL 900s; detail TTL 300s; tenant connections 3600s
- Writes delete the related keys

## Gaps

- Caches global lists, not per-user authorized views
- Connection cache stores secrets
- Some declared keys are never written (`tenantBySlug`, `userTenants`, `tenantUsers`, `userSession`)
- `deleteByPrefix` does not paginate KV list results
