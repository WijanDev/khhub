import { getCacheUseCases } from '@/server/cache/cache-use-cases';
import type { Env } from '@/server/env';

const CACHE_TYPES = ['users', 'tenants', 'sessions'] as const;
type CacheType = (typeof CACHE_TYPES)[number];

export async function purgeCacheHandler(env: Env) {
  const deletedCount = await getCacheUseCases(env).purgeAllCache.execute();
  return {
    message: 'All cache purged successfully',
    deletedCount,
  };
}

export async function purgeCacheByTypeHandler(env: Env, data: { type: string }) {
  if (!CACHE_TYPES.includes(data.type as CacheType)) {
    throw new Error('Invalid cache type. Must be: users, tenants, or sessions');
  }

  const deletedCount = await getCacheUseCases(env).purgeCacheByType.execute(data.type as CacheType);
  return {
    message: `${data.type} cache purged successfully`,
    deletedCount,
  };
}
