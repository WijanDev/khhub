import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { adminMiddleware } from './middleware';
import { getWorkerEnv } from './worker-env';
import { purgeCacheByTypeHandler, purgeCacheHandler } from './cache.server';

const CacheTypeSchema = z.object({
  type: z.string().min(1),
});

export const purgeCache = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .handler(async () => purgeCacheHandler(getWorkerEnv()));

export const purgeCacheByType = createServerFn({ method: 'POST' })
  .inputValidator(CacheTypeSchema)
  .middleware([adminMiddleware])
  .handler(async ({ data }) => purgeCacheByTypeHandler(getWorkerEnv(), data));
