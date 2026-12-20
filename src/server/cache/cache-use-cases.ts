import { createCacheManager } from './infrastructure/kv-cache';
import { PurgeAllCacheUseCase } from './application/use-cases/purge-all-cache.use-case';
import { PurgeCacheByTypeUseCase } from './application/use-cases/purge-cache-by-type.use-case';
import type { Env } from '../env';

export const getCacheUseCases = (env: Env) => {
    const cacheManager = createCacheManager(env.CACHE);
    return {
        purgeAllCache: new PurgeAllCacheUseCase(cacheManager),
        purgeCacheByType: new PurgeCacheByTypeUseCase(cacheManager),
    };
};
