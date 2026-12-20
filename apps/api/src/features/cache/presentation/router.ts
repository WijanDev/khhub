import { Hono } from 'hono';
import type { Env, Variables } from '@shared/domain/types';
import { createCacheManager } from '@cache/infrastructure/kv-cache';
import { PurgeAllCacheUseCase } from '@cache/application/use-cases/purge-all-cache.use-case';
import { PurgeCacheByTypeUseCase } from '@cache/application/use-cases/purge-cache-by-type.use-case';

const cacheRoutes = new Hono<{ Bindings: Env; Variables: Variables }>();

const getUseCases = (c: any) => {
    const cacheManager = createCacheManager(c.env.CACHE);
    return {
        purgeAllCache: new PurgeAllCacheUseCase(cacheManager),
        purgeCacheByType: new PurgeCacheByTypeUseCase(cacheManager),
    };
};

cacheRoutes
    // Cache management endpoints
    .post('/purge', async (c) => {
        try {
            const useCases = getUseCases(c);
            const deletedCount = await useCases.purgeAllCache.execute();

            return c.json({
                message: 'All cache purged successfully',
                deletedCount
            });
        } catch (error) {
            console.error('Error purging cache:', error);
            return c.json({ error: 'Failed to purge cache' }, 500);
        }
    })
    .post('/purge/:type', async (c) => {
        try {
            const type = c.req.param('type') as 'users' | 'tenants' | 'sessions';

            if (!['users', 'tenants', 'sessions'].includes(type)) {
                return c.json({ error: 'Invalid cache type. Must be: users, tenants, or sessions' }, 400);
            }

            const useCases = getUseCases(c);
            const deletedCount = await useCases.purgeCacheByType.execute(type);

            return c.json({
                message: `${type} cache purged successfully`,
                deletedCount
            });
        } catch (error) {
            console.error(`Error purging ${c.req.param('type')} cache:`, error);
            return c.json({ error: 'Failed to purge cache' }, 500);
        }
    });

export default cacheRoutes;
